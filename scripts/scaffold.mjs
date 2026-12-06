#!/usr/bin/env node
/**
 * يولّد أجزاء المشروع من source/plan.json:
 * ملفات الفقرات والتكوينيات من templates/part، ويضبط ترتيب الكتل.
 * لا يكتب نصًا تعليميًا، ولا يمسّ ملفًا موجودًا.
 */
import { cpSync, existsSync, readFileSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = dirname(dirname(fileURLToPath(import.meta.url)));
const PROJECTS = join(ROOT, "projects");
const PARTS = join(ROOT, "templates", "part");

function fail(message) {
  console.error(`✗ ${message}`);
  process.exit(1);
}

function resolveProject(arg) {
  if (!arg) fail("الاستخدام: node scripts/scaffold.mjs <slug|path>");
  if (existsSync(join(PROJECTS, arg))) return join(PROJECTS, arg);
  if (existsSync(arg)) return arg;
  fail(`مشروع غير موجود: ${arg}`);
}

function readJson(path) {
  try {
    return JSON.parse(readFileSync(path, "utf8"));
  } catch (error) {
    fail(`JSON غير صالح في ${path}: ${error.message}`);
  }
}

function writeJson(path, value) {
  writeFileSync(path, `${JSON.stringify(value, null, 2)}\n`);
}

const arg = process.argv[2];
if (arg === "--help" || arg === "-h") {
  console.log("الاستخدام: node scripts/scaffold.mjs <slug|path>");
  process.exit(0);
}

const projectDir = resolveProject(arg);
const projectPath = join(projectDir, "project.json");
const planPath = join(projectDir, "source", "plan.json");

const project = readJson(projectPath);
const plan = readJson(planPath);

if (!Array.isArray(plan.paragraphs)) fail("plan.json بلا مصفوفة paragraphs");

const keys = new Set();
for (const paragraph of plan.paragraphs) {
  if (!/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(paragraph.key ?? "")) {
    fail(`مفتاح فقرة غير صالح: ${JSON.stringify(paragraph.key)}`);
  }
  if (keys.has(paragraph.key)) fail(`مفتاح مكرر في الخطة: ${paragraph.key}`);
  keys.add(paragraph.key);
}

const created = [];

function createFromTemplate(templateName, targetPath, title) {
  if (existsSync(targetPath)) return false;
  const source = join(PARTS, templateName);
  const text = readFileSync(source, "utf8").replaceAll("{{title}}", title);
  writeFileSync(targetPath, text);
  created.push(targetPath.slice(projectDir.length + 1));
  return true;
}

const desired = [];

for (const [index, paragraph] of plan.paragraphs.entries()) {
  const nn = String(index + 1).padStart(2, "0");
  const part = `paragraphs/${nn}-${paragraph.key}.json`;
  createFromTemplate("paragraph.json", join(projectDir, part), paragraph.title);
  desired.push({ kind: "paragraph", part });

  if (paragraph.formative) {
    const formativePart = `paragraphs/formative-${nn}-${paragraph.key}.json`;
    createFromTemplate("formative.json", join(projectDir, formativePart), paragraph.title);
    desired.push({ kind: "formative_assessment", part: formativePart, after: part });
  }
}

const blocks = Array.isArray(project.blocks) ? project.blocks : [];
const preBlock = blocks.find((block) => block.kind === "pre_assessment") ?? { kind: "pre_assessment", part: "pre/pre.json" };
const finalBlock = blocks.find((block) => block.kind === "final_assessment") ?? { kind: "final_assessment", part: "final/final.json" };
const middle = blocks.filter((block) => block !== preBlock && block !== finalBlock);

for (const block of middle) {
  if (!existsSync(join(projectDir, block.part))) {
    fail(`كتلة تشير إلى ملف مفقود: ${block.part}`);
  }
}

const alreadyInMiddle = new Map(middle.map((block) => [block.part, block]));
const merged = desired.map((block) => alreadyInMiddle.get(block.part) ?? block);
const leftovers = middle.filter((block) => !desired.some((item) => item.part === block.part));
const nextBlocks = [preBlock, ...merged, ...leftovers, finalBlock];

const before = JSON.stringify(project.blocks ?? []);
project.blocks = nextBlocks;
const changed = JSON.stringify(nextBlocks) !== before;

if (changed) writeJson(projectPath, project);

if (!plan.scaffolded && desired.length) {
  plan.scaffolded = true;
  writeJson(planPath, plan);
}

if (!created.length && !changed) {
  console.log("✓ لا تغيير — كل الأجزاء موجودة");
  process.exit(0);
}

if (created.length) console.log(`+ ملفات جديدة: ${created.length}\n  ${created.join("\n  ")}`);
if (changed) console.log("✓ حُدِّث ترتيب الكتل في project.json");
if (!desired.length) console.log("… الخطة فارغة: أضف فقرات إلى source/plan.json ثم أعد التشغيل");
