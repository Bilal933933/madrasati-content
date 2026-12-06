#!/usr/bin/env node
/**
 * مدقّق مشاريع madrasati-content.
 *
 * يفحص بنية الفقرات ومستندات TipTap والتقييمات قبل الاستيراد:
 * العقد والعلامات، سقف عقد الفقرة، اجتماع قائمة ومخطط، الإبراز،
 * المخطط (Mermaid)، عدد أسئلة كل تقييم، ووجود الملفات التي يشير إليها project.json.
 *
 * الاستخدام:
 *   node scripts/validate.mjs                      # كل المشاريع
 *   node scripts/validate.mjs arabic-pri4-t1-...   # مشروع واحد
 */

import fs from "node:fs";
import path from "node:path";
import process from "node:process";

const ROOT = path.resolve(path.dirname(new URL(import.meta.url).pathname), "..");
const PROJECTS_DIR = path.join(ROOT, "projects");

const ALLOWED_NODES = new Set([
  "doc",
  "paragraph",
  "heading",
  "bulletList",
  "orderedList",
  "listItem",
  "blockquote",
  "text",
  "hardBreak",
  "diagram",
]);
const ALLOWED_MARKS = new Set(["bold", "italic", "strike"]);
const MERMAID_START =
  /^(flowchart|graph|sequenceDiagram|classDiagram|stateDiagram(-v2)?|erDiagram|gantt|pie|journey|mindmap|timeline)\b/;

const MAX_DEPTH = 12;
const MAX_DIAGRAM_LENGTH = 20_000;
const MAX_NODES = 4;
const MAX_NODES_TWO_AXES = 6;

const WORD_RANGES = {
  "grade-1": [40, 80],
  "grade-2": [40, 80],
  "grade-3": [40, 80],
  "grade-4": [80, 140],
  "grade-5": [80, 140],
  "grade-6": [80, 140],
  "grade-7": [120, 200],
  "grade-8": [120, 200],
  "grade-9": [120, 200],
  "grade-10": [150, 250],
  "grade-11": [150, 250],
  "grade-12": [150, 250],
};

const ASSESSMENT_LIMITS = {
  pre: [3, 6],
  final: [4, 8],
  formative: [1, 3],
};

const results = [];
function report(level, file, message) {
  results.push({ level, file, message });
}

function readJson(file) {
  try {
    return JSON.parse(fs.readFileSync(file, "utf8"));
  } catch (error) {
    report("error", file, `JSON غير صالح: ${error.message}`);
    return null;
  }
}

function textOf(node) {
  if (!node) return "";
  if (node.type === "text") return node.text ?? "";
  return (node.content ?? []).map(textOf).join("");
}

function words(text) {
  return (text.match(/[\u0600-\u06FF]+/g) ?? []).length;
}

function normalize(text) {
  return text.replace(/[إأآا]/g, "ا").replace(/[ىي]/g, "ي").replace(/\s+/g, " ").trim();
}

/* ---------------------------------- TipTap --------------------------------- */

function checkMarks(node, file) {
  for (const mark of node.marks ?? []) {
    if (!ALLOWED_MARKS.has(mark.type)) {
      report("error", file, `علامة غير مسموحة: ${mark.type}`);
    }
  }
}

function checkDiagram(node, file) {
  const code = node.attrs?.content;
  if (typeof code !== "string" || code.trim() === "") {
    report("error", file, "عقدة diagram بلا attrs.content");
    return;
  }
  if (code.length > MAX_DIAGRAM_LENGTH) {
    report("error", file, `مخطط أطول من ${MAX_DIAGRAM_LENGTH} حرف`);
  }
  if (!MERMAID_START.test(code.trim())) {
    report("error", file, "المخطط لا يبدأ بكلمة Mermaid معروفة");
  }
  if (!/(-->|---|==>|-.->)/.test(code)) {
    report("error", file, "المخطط بلا أسهم بين العقد");
  }
  if (/\b(classDef|style)\b/.test(code)) {
    report("error", file, "المخطط يستخدم classDef/style؛ ألوان الموقع تُطبَّق تلقائيًا");
  }
  for (const match of code.matchAll(/\[([^\]]*)\]/g)) {
    const label = match[1].trim();
    if (!label) continue;
    if (!/^".*"$/.test(label)) {
      report("error", file, `تسمية عقدة بلا اقتباس: [${label}]`);
    } else if (label.replace(/"/g, "").split(/\s+/).length > 6) {
      report("warn", file, `تسمية عقدة طويلة: ${label}`);
    }
  }
}

function checkDoc(doc, file, { title, grade }) {
  if (!doc || doc.type !== "doc") {
    report("error", file, "المستند ليس doc صالحًا");
    return;
  }

  const top = doc.content ?? [];
  const nodeTypes = [];
  const headings = [];
  const countBold = (node) =>
    node.type === "text"
      ? ((node.marks ?? []).some((m) => m.type === "bold") ? 1 : 0)
      : (node.content ?? []).reduce((sum, child) => sum + countBold(child), 0);

  const walk = (node, depth) => {
    if (depth > MAX_DEPTH) {
      report("error", file, `العمق يتجاوز ${MAX_DEPTH}`);
      return;
    }
    if (!ALLOWED_NODES.has(node.type)) {
      report("error", file, `عقدة غير مسموحة: ${node.type}`);
    }
    if (node.type === "text") {
      if (!node.text || node.text.trim() === "") {
        report("error", file, "عقدة نص فارغة");
      }
      if (node.text.includes("\n")) {
        report("error", file, "سطر جديد داخل text — استخدم hardBreak");
      }
    }
    checkMarks(node, file);
    (node.content ?? []).forEach((child) => walk(child, depth + 1));
  };

  const walkNode = (node, depth) => {    nodeTypes.push(node.type);
    if (node.type === "heading") {
      const level = node.attrs?.level;
      headings.push(textOf(node));
      if (![1, 2, 3].includes(level)) {
        report("error", file, `مستوى عنوان خارج 1–3: ${JSON.stringify(node.attrs)}`);
      }
      if (!textOf(node).trim()) {
        report("error", file, "عنوان فارغ");
      }
    }
    if (node.type === "bulletList" || node.type === "orderedList") {
      const items = node.content ?? [];
      if (items.length < 2 || items.length > 5) {
        report("error", file, `قائمة بـ${items.length} عناصر (المسموح 2–5)`);
      }
    }
    if (node.type === "diagram") checkDiagram(node, file);
    (node.content ?? []).forEach((child) => {
      if (node.type === "diagram") return;
      walkNode(child, depth + 1);
    });
  };

  top.forEach((node) => walkNode(node, 0));
  top.forEach((node) => walk(node, 0));

  const listCount = nodeTypes.filter((t) => t === "bulletList" || t === "orderedList").length;
  const diagramCount = nodeTypes.filter((t) => t === "diagram").length;
  if (listCount > 0 && diagramCount > 0) {
    report("error", file, "قائمة ومخطط في الفقرة نفسها: ثلاث تمثيلات للتسلسل");
  }

  const proseBold = top
    .filter((node) => node.type === "paragraph")
    .reduce((sum, node) => sum + countBold(node), 0);

  const cap = headings.length >= 2 ? MAX_NODES_TWO_AXES : MAX_NODES;
  if (top.length > cap) {
    report("error", file, `الفقرة ${top.length} عقدًا (السقف ${cap})`);
  }
  if (headings.length === 1) {
    report("error", file, "عنوان فرعي وحيد: العناوين لمحورين فقط");
  }
  if (headings.length >= 2 && top.length <= MAX_NODES) {
    report("warn", file, "عنوانان في فقرة قصيرة — تأكد أن لكل محور مادته");
  }
  for (const heading of headings) {
    if (title && normalize(heading) === normalize(title)) {
      report("error", file, "عنوان فرعي يكرّر عنوان الفقرة");
    }
  }
  if (proseBold > 3) {
    report("warn", file, `${proseBold} إبرازات في النص (المرغوب ≤ 3)`);
  }

  if (grade && WORD_RANGES[grade]) {
    const [min, max] = WORD_RANGES[grade];
    const count = words(textOf(doc));
    if (count < min || count > max) {
      report("warn", file, `عدد الكلمات ${count} خارج حدود ${grade} (${min}–${max})`);
    }
  }

  if (title && title.includes("{{TODO}}")) {
    report("error", file, "عنوان فيه {{TODO}}");
  }
  if (JSON.stringify(doc).includes("{{TODO}}")) {
    report("error", file, "المستند فيه {{TODO}}");
  }
}

/* ------------------------------- Assessments ------------------------------- */

function checkAssessment(file, data, kind) {
  const questions = data?.questions ?? [];
  const [min, max] = ASSESSMENT_LIMITS[kind] ?? [1, 20];

  if (questions.length < min || questions.length > max) {
    report("error", file, `عدد الأسئلة ${questions.length} خارج ${min}–${max} (${kind})`);
  }

  questions.forEach((question, index) => {
    const label = `سؤال ${index + 1}`;
    if (!["mcq", "true_false"].includes(question.type)) {
      report("error", file, `${label}: نوع غير مدعوم ${question.type}`);
    }
    if (!question.content?.trim()) {
      report("error", file, `${label}: نص فارغ`);
    }
    if (question.type === "mcq") {
      const options = question.options ?? [];
      if (options.length < 3 || options.length > 4) {
        report("error", file, `${label}: ${options.length} خيارات (المسموح 3–4)`);
      }
      if (!Number.isInteger(question.correct_index) || question.correct_index < 0 || question.correct_index >= options.length) {
        report("error", file, `${label}: correct_index خارج الخيارات`);
      }
      if (new Set(options.map((o) => o.trim())).size !== options.length) {
        report("warn", file, `${label}: خيارات مكررة`);
      }
    }
    if (question.type === "true_false" && typeof question.correct_answer !== "boolean") {
      report("error", file, `${label}: correct_answer ليس منطقيًا`);
    }
  });
}

/* ---------------------------------- Project -------------------------------- */

function validateProject(slug) {
  const dir = path.join(PROJECTS_DIR, slug);
  const projectFile = path.join(dir, "project.json");
  const project = readJson(projectFile);
  if (!project) return;

  if (project.slug !== slug) {
    report("error", projectFile, `slug في الملف "${project.slug}" لا يطابق المجلد`);
  }
  if (!project.title?.trim()) {
    report("error", projectFile, "عنوان المشروع فارغ");
  }
  if (JSON.stringify(project).includes("{{TODO}}")) {
    report("error", projectFile, "project.json فيه {{TODO}}");
  }

  const grade = project.curriculum?.grade;
  const blocks = project.blocks ?? [];
  const paragraphFiles = [];

  blocks.forEach((block, index) => {
    const file = path.join(dir, block.part);
    if (!fs.existsSync(file)) {
      report("error", projectFile, `الكتلة ${index + 1} تشير إلى ملف غير موجود: ${block.part}`);
      return;
    }
    if (block.kind === "paragraph") paragraphFiles.push(block.part);
  });

  if (blocks[0]?.kind !== "pre_assessment") {
    report("error", projectFile, "الرحلة لا تبدأ بالقبلي");
  }
  if (blocks.at(-1)?.kind !== "final_assessment") {
    report("error", projectFile, "الرحلة لا تنتهي بالختامي");
  }

  for (const part of paragraphFiles) {
    const file = path.join(dir, part);
    const data = readJson(file);
    if (!data) continue;
    if (!data.title?.trim()) report("error", file, "عنوان الفقرة فارغ");
    checkDoc(data.content, file, { title: data.title, grade });
  }

  const assessmentFiles = [
    ["pre/pre.json", "pre"],
    ["final/final.json", "final"],
  ];
  for (const [part, kind] of assessmentFiles) {
    const file = path.join(dir, part);
    if (!fs.existsSync(file)) continue;
    const data = readJson(file);
    if (data) checkAssessment(file, data, kind);
  }

  for (const part of fs.existsSync(path.join(dir, "paragraphs")) ? fs.readdirSync(path.join(dir, "paragraphs")) : []) {
    if (!/^formative-.*\.json$/.test(part)) continue;
    const file = path.join(dir, "paragraphs", part);
    const data = readJson(file);
    if (data) checkAssessment(file, data, "formative");
  }
}

/* ------------------------------------ Run ---------------------------------- */

const target = process.argv[2];
const slugs = target
  ? [target]
  : fs.existsSync(PROJECTS_DIR)
    ? fs.readdirSync(PROJECTS_DIR).filter((name) => fs.existsSync(path.join(PROJECTS_DIR, name, "project.json")))
    : [];

if (slugs.length === 0) {
  console.error("لا مشاريع للفحص.");
  process.exit(1);
}

for (const slug of slugs) validateProject(slug);

const errors = results.filter((r) => r.level === "error");
const warnings = results.filter((r) => r.level === "warn");
const relative = (file) => path.relative(ROOT, file);

for (const item of results) {
  const icon = item.level === "error" ? "✗" : "!";
  console.log(`${icon} ${relative(item.file)} — ${item.message}`);
}

console.log(
  `\n${slugs.length} مشروعًا · ${errors.length} خطأ · ${warnings.length} تحذير`
);
process.exit(errors.length > 0 ? 1 : 0);
