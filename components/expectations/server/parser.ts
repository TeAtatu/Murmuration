import type {
  ParsedRequirement,
  RequirementMetadata,
  RequirementStory,
} from "./types.js";
import { parseSuccessCriteria } from "./successCriteria.js";

function extractTableValue(row: string, key: string): string {
  const re = new RegExp(
    `\\*\\*${key}\\*\\*:?\\s*\\|\\s*([^|]+)`,
    "i",
  );
  const m = row.match(re);
  if (!m) return "";
  return m[1].trim();
}

function parseMetadataTable(block: string): RequirementMetadata {
  const lines = block.split("\n").filter((l) => l.includes("|"));
  const meta: RequirementMetadata = {
    id: "",
    priority: "",
    owner: "",
    lastUpdated: "",
  };
  for (const line of lines) {
    if (/^\|\s*---/.test(line)) continue;
    const id = extractTableValue(line, "ID");
    if (id) meta.id = id.replace(/`/g, "").trim();
    const priority = extractTableValue(line, "Priority");
    if (priority) meta.priority = priority.replace(/`/g, "").trim();
    const owner = extractTableValue(line, "Owner");
    if (owner) meta.owner = owner.trim();
    const lastUpdated = extractTableValue(line, "Last updated");
    if (lastUpdated) meta.lastUpdated = lastUpdated.trim();
  }
  return meta;
}

function parseStoryTable(block: string): RequirementStory {
  const story: RequirementStory = { whenI: "", iWant: "", soThat: "" };
  for (const line of block.split("\n")) {
    const when = line.match(/\|\s*\*\*WHEN(?:\s+I)?:\*\*\s*\|\s*([^|]+)/i);
    if (when) story.whenI = when[1].trim();
    const want = line.match(/\|\s*\*\*(?:I\s+)?WANT:\*\*\s*\|\s*([^|]+)/i);
    if (want) story.iWant = want[1].trim();
    const so = line.match(/\|\s*\*\*SO THAT:\*\*\s*\|\s*([^|]+)/i);
    if (so) story.soThat = so[1].trim();
  }
  return story;
}

function sectionContent(body: string, heading: string): string {
  const re = new RegExp(
    `## ${heading}\\s*\\n([\\s\\S]*?)(?=\\n## |$)`,
    "i",
  );
  const m = body.match(re);
  return m ? m[1].trim() : "";
}

export function parseRequirementMarkdown(
  raw: string,
  filename: string,
): ParsedRequirement {
  const titleMatch = raw.match(/^#\s+Requirement:\s*(.+)$/m);
  const title = titleMatch?.[1]?.trim() || filename.replace(/\.md$/, "");

  const storyIdx = raw.search(/\n## Story\b/i);
  const metaBlock =
    storyIdx >= 0 ? raw.slice(0, storyIdx) : raw.split("\n## ")[0] ?? raw;
  const metadata = parseMetadataTable(metaBlock);

  const storyBlock = sectionContent(raw, "Story");
  const story = parseStoryTable(storyBlock);

  const description = sectionContent(raw, "Description");
  const background = sectionContent(raw, "Background");
  const processFlows = sectionContent(raw, "Process flows");
  const scBlock = sectionContent(raw, "Success criteria");
  const { intro, items } = parseSuccessCriteria(scBlock);

  return {
    title,
    metadata,
    story,
    description,
    background,
    processFlows,
    successCriteriaIntro: intro,
    successCriteria: items,
    raw,
  };
}

export function filenameToId(filename: string): string {
  return filename.replace(/\.md$/i, "");
}
