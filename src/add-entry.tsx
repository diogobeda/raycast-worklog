import { Form, ActionPanel, Action, showToast, Toast, closeMainWindow } from "@raycast/api";
import { useState } from "react";
import { writeFileSync, readFileSync, existsSync, mkdirSync } from "fs";
import { homedir } from "os";
import { join, dirname } from "path";

const WORKLOG_PATH = join(homedir(), "Documents", "WORKLOG.md");

function formatDate(date: Date): string {
  const options: Intl.DateTimeFormatOptions = {
    weekday: "long",
    year: "numeric",
    month: "long",
    day: "numeric",
  };
  return date.toLocaleDateString("en-US", options);
}

function addWorklogEntry(entry: string, link?: string): void {
  const today = new Date();
  const dateHeader = `## ${formatDate(today)}`;
  const entryLine = link ? `- ${entry} [[${link}]]` : `- ${entry}`;

  // Ensure the Documents directory exists
  const docDir = dirname(WORKLOG_PATH);
  if (!existsSync(docDir)) {
    mkdirSync(docDir, { recursive: true });
  }

  let content = "";
  if (existsSync(WORKLOG_PATH)) {
    content = readFileSync(WORKLOG_PATH, "utf-8");
  }

  // Check if today's date header exists
  if (content.includes(dateHeader)) {
    // Find the date header and add the entry right after it
    const lines = content.split("\n");
    const headerIndex = lines.findIndex((line) => line === dateHeader);

    if (headerIndex !== -1) {
      // Insert the entry after the date header (and any existing entries)
      let insertIndex = headerIndex + 1;

      // Skip empty lines after the header
      while (insertIndex < lines.length && lines[insertIndex].trim() === "") {
        insertIndex++;
      }

      // Find the right position (after existing entries for this date, before next section)
      while (
        insertIndex < lines.length &&
        !lines[insertIndex].startsWith("##") &&
        (lines[insertIndex].startsWith("-") || lines[insertIndex].trim() === "")
      ) {
        insertIndex++;
      }

      lines.splice(insertIndex, 0, entryLine);
      content = lines.join("\n");
    }
  } else {
    // Add new date header at the top
    if (content.trim()) {
      content = `${dateHeader}\n${entryLine}\n\n${content}`;
    } else {
      content = `${dateHeader}\n${entryLine}\n`;
    }
  }

  writeFileSync(WORKLOG_PATH, content, "utf-8");
}

export default function Command() {
  const [entry, setEntry] = useState("");
  const [link, setLink] = useState("");

  async function handleSubmit() {
    if (!entry.trim()) {
      await showToast({
        style: Toast.Style.Failure,
        title: "Entry cannot be empty",
      });
      return;
    }

    try {
      addWorklogEntry(entry.trim(), link.trim() || undefined);
      await showToast({
        style: Toast.Style.Success,
        title: "Entry added to worklog",
      });
      await closeMainWindow();
    } catch (error) {
      await showToast({
        style: Toast.Style.Failure,
        title: "Failed to add entry",
        message: error instanceof Error ? error.message : String(error),
      });
    }
  }

  return (
    <Form
      actions={
        <ActionPanel>
          <Action.SubmitForm title="Add Entry" onSubmit={handleSubmit} />
        </ActionPanel>
      }
    >
      <Form.TextArea
        id="entry"
        title="Work Entry"
        placeholder="What did you work on?"
        value={entry}
        onChange={setEntry}
      />
      <Form.TextField
        id="link"
        title="Link (Optional)"
        placeholder="https://..."
        value={link}
        onChange={setLink}
      />
    </Form>
  );
}
