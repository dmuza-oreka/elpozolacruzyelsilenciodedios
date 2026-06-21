import fs from "fs";
import path from "path";

export interface Chapter {
  id: string;
  title: string;
  subtitle: string;
  content: string;
}

const FILES = [
  "00_portadilla.md",
  "02_prologo.md",
  "03_capitulo_01.md",
  "04_capitulo_02.md",
  "05_capitulo_03.md",
  "06_capitulo_04.md",
  "07_capitulo_05.md",
  "08_capitulo_06.md",
  "09_capitulo_07.md",
  "10_capitulo_08.md",
  "11_capitulo_09.md",
  "12_epilogo.md",
];

function parseMarkdown(raw: string): { title: string; subtitle: string; content: string } {
  const lines = raw.split("\n");
  let title = "";
  let subtitle = "";
  const contentLines: string[] = [];
  let pastHeader = false;
  let headerCount = 0;

  for (const line of lines) {
    if (!pastHeader && line.startsWith("# ") && headerCount === 0) {
      title = line.replace(/^#\s+/, "").trim();
      headerCount++;
      continue;
    }
    if (!pastHeader && line.startsWith("## ")) {
      subtitle = line.replace(/^##\s+/, "").trim();
      headerCount++;
      continue;
    }
    if (!pastHeader && line.trim() === "---" && headerCount >= 1) {
      pastHeader = true;
      continue;
    }
    if (headerCount >= 1) {
      pastHeader = true;
    }
    if (pastHeader) {
      contentLines.push(line);
    }
  }

  // trim leading/trailing empty lines from content
  const content = contentLines.join("\n").trim();

  return { title, subtitle, content };
}

export function loadChapters(): Chapter[] {
  // Try content dir inside the project first, then parent dir
  let bookDir = path.join(process.cwd(), "content");
  if (!fs.existsSync(bookDir)) {
    bookDir = path.join(process.cwd(), "..");
  }
  const chapters: Chapter[] = [];

  for (const file of FILES) {
    const filePath = path.join(bookDir, file);
    if (!fs.existsSync(filePath)) continue;
    const raw = fs.readFileSync(filePath, "utf-8");
    const { title, subtitle, content } = parseMarkdown(raw);
    const id = file.replace(/\.md$/, "").replace(/^\d+_/, "");
    chapters.push({ id, title, subtitle, content });
  }

  return chapters;
}
