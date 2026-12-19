export type ExportNode = {
  type?: string;
  text?: string;
  attrs?: Record<string, unknown>;
  marks?: Array<{ type: string }>;
  content?: ExportNode[];
};

function escapeInline(text: string): string {
  return text.replace(/([\\`*_[\]<>])/g, "\\$1");
}

function escapeBlockStart(text: string): string {
  return text.replace(/^(\s*)(#|[-+]\s|\d+\.\s)/, "$1\\$2");
}

function wrapMarks(text: string, marks: ExportNode["marks"]): string {
  const match = /^(\s*)([\s\S]*?)(\s*)$/.exec(text);
  const [, lead = "", core = "", trail = ""] = match ?? [];
  if (!core) return text;
  let wrapped = core;
  const types = new Set((marks ?? []).map((mark) => mark.type));
  if (types.has("underline")) wrapped = `<u>${wrapped}</u>`;
  if (types.has("italic")) wrapped = `*${wrapped}*`;
  if (types.has("bold")) wrapped = `**${wrapped}**`;
  return `${lead}${wrapped}${trail}`;
}

function renderInline(nodes: ExportNode[] | undefined): string {
  const text = (nodes ?? [])
    .map((node) => {
      if (node.type === "hardBreak") return "  \n";
      if (node.type === "text") return wrapMarks(escapeInline(node.text ?? ""), node.marks);
      return "";
    })
    .join("");
  return escapeBlockStart(text);
}

function indent(text: string, pad: string): string {
  return text
    .split("\n")
    .map((line, index) => (index === 0 || !line ? line : `${pad}${line}`))
    .join("\n");
}

function renderList(node: ExportNode, ordered: boolean): string {
  const start = typeof node.attrs?.start === "number" ? node.attrs.start : 1;
  return (node.content ?? [])
    .map((item, index) => {
      const marker = ordered ? `${start + index}. ` : "- ";
      const body = (item.content ?? [])
        .map((child) => renderBlock(child))
        .filter(Boolean)
        .join("\n");
      return `${marker}${indent(body, " ".repeat(marker.length))}`;
    })
    .join("\n");
}

function renderBlock(node: ExportNode): string {
  switch (node.type) {
    case "paragraph":
      return renderInline(node.content);
    case "heading": {
      const level = typeof node.attrs?.level === "number" ? node.attrs.level : 1;
      return `${"#".repeat(Math.min(Math.max(level, 1), 6))} ${renderInline(node.content)}`;
    }
    case "bulletList":
      return renderList(node, false);
    case "orderedList":
      return renderList(node, true);
    default:
      return renderInline(node.content);
  }
}

export function documentToMarkdown(doc: ExportNode): string {
  const blocks = (doc.content ?? []).map(renderBlock).filter((block) => block.trim() !== "");
  return blocks.length ? `${blocks.join("\n\n")}\n` : "";
}

export function exportBaseName(title: string): string {
  const base = title
    .trim()
    .replace(/[\\/:*?"<>|\u0000-\u001f]+/g, "")
    .replace(/\s+/g, " ")
    .slice(0, 80)
    .trim();
  return base || "document";
}

export function exportFileName(title: string, extension: string): string {
  return `${exportBaseName(title)}.${extension}`;
}
