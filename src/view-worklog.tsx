import {
  List,
  ActionPanel,
  Action,
  Icon,
  showToast,
  Toast,
} from "@raycast/api";
import { existsSync, readFileSync } from "fs";
import { homedir } from "os";
import { join } from "path";
import { useState, useEffect } from "react";

const WORKLOG_PATH = join(homedir(), "Documents", "WORKLOG.md");

interface WorklogEntry {
  text: string;
  link?: string;
  id: string;
}

interface WorklogDay {
  date: string;
  entries: WorklogEntry[];
}

function parseWorklog(): WorklogDay[] {
  if (!existsSync(WORKLOG_PATH)) {
    return [];
  }

  const content = readFileSync(WORKLOG_PATH, "utf-8");
  const lines = content.split("\n");
  const days: WorklogDay[] = [];
  let currentDay: WorklogDay | null = null;

  for (const line of lines) {
    if (line.startsWith("## ")) {
      // New date header
      if (currentDay && currentDay.entries.length > 0) {
        days.push(currentDay);
      }
      currentDay = {
        date: line.substring(3).trim(),
        entries: [],
      };
    } else if (line.startsWith("- ") && currentDay) {
      // Entry under current date
      const entryText = line.substring(2).trim();
      if (entryText) {
        // Parse link if present: format is "text [[url]]"
        const linkMatch = entryText.match(/^(.+?)\s*\[\[(.+?)\]\]$/);
        if (linkMatch) {
          currentDay.entries.push({
            text: linkMatch[1].trim(),
            link: linkMatch[2].trim(),
            id: `${currentDay.date}-${currentDay.entries.length}`,
          });
        } else {
          currentDay.entries.push({
            text: entryText,
            id: `${currentDay.date}-${currentDay.entries.length}`,
          });
        }
      }
    }
  }

  // Add the last day if it has entries
  if (currentDay && currentDay.entries.length > 0) {
    days.push(currentDay);
  }

  return days;
}

export default function Command() {
  const [worklogDays, setWorklogDays] = useState<WorklogDay[]>([]);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    try {
      const days = parseWorklog();
      setWorklogDays(days);
    } catch (error) {
      showToast({
        style: Toast.Style.Failure,
        title: "Failed to load worklog",
        message: error instanceof Error ? error.message : String(error),
      });
    } finally {
      setIsLoading(false);
    }
  }, []);

  if (!isLoading && worklogDays.length === 0) {
    return (
      <List>
        <List.EmptyView
          icon={Icon.Document}
          title="No worklog entries yet"
          description="Use 'Add Worklog Entry' to create your first entry"
        />
      </List>
    );
  }

  return (
    <List
      isLoading={isLoading}
      searchBarPlaceholder="Search worklog entries..."
    >
      {worklogDays.map((day) => (
        <List.Section key={day.date} title={day.date}>
          {day.entries.map((entry) => (
            <List.Item
              key={entry.id}
              title={entry.link ? `${entry.text} - ${entry.link}` : entry.text}
              icon={Icon.Circle}
              accessories={
                entry.link ? [{ text: "🔗", tooltip: entry.link }] : []
              }
              actions={
                <ActionPanel>
                  {entry.link && (
                    <Action.OpenInBrowser
                      title="Open Link"
                      url={entry.link}
                      shortcut={{ modifiers: ["cmd"], key: "l" }}
                    />
                  )}
                  <Action.CopyToClipboard
                    title="Copy Entry"
                    content={entry.link || entry.text}
                    shortcut={{ modifiers: ["cmd"], key: "c" }}
                  />
                  <Action.CopyToClipboard
                    title="Copy Entry with Date"
                    content={`${day.date}\n- ${entry.text}`}
                    shortcut={{ modifiers: ["cmd", "shift"], key: "c" }}
                  />
                  <Action.Open
                    title="Open Worklog File"
                    target={WORKLOG_PATH}
                    shortcut={{ modifiers: ["cmd"], key: "o" }}
                  />
                  <Action.ShowInFinder
                    title="Show in Finder"
                    path={WORKLOG_PATH}
                    shortcut={{ modifiers: ["cmd", "shift"], key: "f" }}
                  />
                </ActionPanel>
              }
            />
          ))}
        </List.Section>
      ))}
    </List>
  );
}
