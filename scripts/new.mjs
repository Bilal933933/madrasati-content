#!/usr/bin/env node
/**
 * ينشئ مشروع درس جديدًا من templates/project.
 * لا يكتب محتوى تعليميًا: يضع الهوية والهيكل ويترك {{TODO}}.
 */
import { cpSync, existsSync, readFileSync, readdirSync, rmSync, statSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = dirname(dirname(fileURLToPath(import.meta.url)));
const TEMPLATE = join(ROOT, "templates", "project");
const PROJECTS = join(ROOT, "projects");

const USAGE = `الاستخدام:
  node scripts/new.mjs --name=<kebab> --title=<عنوان> --stage=<primary|prep|secondary> \\
    --grade=<1-6> --semester=<t1|t2> --subject=<key> [--unit=<n>] [--book=<id>] [--pages=<37-41>]

المطلوب: name, title, stage, grade, semester, subject`;

function fail(message) {
  console.error(`✗ ${message}`);
  process.exit(1);
}

function parseArgs(argv) {
  const out = {};
  for (let i = 0; i < argv.length; i += 1) {
    const arg = argv[i];
    if (arg === "--help" || arg === "-h") {
      console.log(USAGE);
      process.exit(0);
    }
    if (!arg.startsWith("--")) fail(`وسيط غير معروف: ${arg}\n${USAGE}`);
    const [rawKey, inline] = arg.slice(2).split("=");
    const value = inline ?? argv[++i];
    if (value === undefined) fail(`الوسيط --${rawKey} بلا قيمة`);
    out[rawKey] = value;
  }
  return out;
}

function parsePages(input) {
  if (!input) return [];
  const pages = new Set();
  for (const part of String(input).split(",")) {
    const range = part.trim().match(/^(\d+)(?:-(\d+))?$/);
    if (!range) fail(`قيمة صفحات غير صالحة: ${part}`);
    const from = Number(range[1]);
    const to = range[2] ? Number(range[2]) : from;
    if (to < from) fail(`نطاق صفحات معكوس: ${part}`);
    for (let p = from; p <= to; p += 1) pages.add(p);
  }
  return [...pages].sort((a, b) => a - b);
}

function formatPages(pages) {
  if (!pages.length) return "لم تُحدَّد";
  const pad = (n) => String(n).padStart(3, "0");
  return pages.length === 1 ? `page_${pad(pages[0])}` : `page_${pad(pages[0])} … page_${pad(pages.at(-1))}`;
}

function replaceTokens(text, tokens) {
  return text.replace(/\{\{(\w+)\}\}/g, (match, key) => {
    return Object.hasOwn(tokens, key) ? tokens[key] : match;
  });
}

function walk(dir) {
  for (const entry of readdirSync(dir)) {
    const path = join(dir, entry);
    if (statSync(path).isDirectory()) walk(path);
    else if (path.endsWith(".md")) {
      const original = readFileSync(path, "utf8");
      const replaced = replaceTokens(original, TOKENS);
      if (replaced !== original) writeFileSync(path, replaced);
    }
  }
}

const args = parseArgs(process.argv.slice(2));
const missing = ["name", "title", "stage", "grade", "semester", "subject"].filter((key) => !args[key]);
if (missing.length) fail(`وسائط ناقصة: ${missing.map((k) => `--${k}`).join(", ")}\n${USAGE}`);

const taxonomy = JSON.parse(readFileSync(join(ROOT, "schema", "taxonomy.json"), "utf8"));
const name = args.name.trim();

if (!/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(name)) fail("--name يجب أن يكون كلمات إنجليزية صغيرة مفصولة بشرطات");

const stage = taxonomy.stages.find((item) => item.key === args.stage);
if (!stage) fail(`مرحلة غير معروفة: ${args.stage} (المتاح: ${taxonomy.stages.map((s) => s.key).join(", ")})`);

const gradeKey = /^\d+$/.test(args.grade) ? `grade-${args.grade}` : args.grade;
if (!stage.grades.includes(gradeKey)) fail(`الصف ${gradeKey} ليس داخل ${stage.name} (المتاح: ${stage.grades.join(", ")})`);

const semester = taxonomy.semesters.find((item) => item.key === args.semester || item.code === args.semester);
if (!semester) fail(`فصل غير معروف: ${args.semester} (المتاح: ${taxonomy.semesters.map((s) => s.code).join(", ")})`);

const subject = taxonomy.subjects.find((item) => item.key === args.subject);
if (!subject) fail(`مادة غير معروفة: ${args.subject} (المتاح: ${taxonomy.subjects.map((s) => s.key).join(", ")})`);

const gradeNumber = gradeKey.replace("grade-", "");
const slug = `${subject.key}-${stage.code}${gradeNumber}-${semester.code}-${name}`;
const target = join(PROJECTS, slug);

if (existsSync(target)) fail(`المشروع موجود: ${target}`);

const pages = parsePages(args.pages);
const unit = args.unit ? Number(args.unit) : null;
if (args.unit && (!Number.isInteger(unit) || unit < 1)) fail("--unit يجب أن يكون عددًا صحيحًا موجبًا");

cpSync(TEMPLATE, target, { recursive: true });

const TOKENS = {
  slug,
  title: args.title,
  stage: stage.key,
  grade: gradeKey,
  semester: semester.key,
  subject: subject.key,
  book: args.book ?? "",
  book_title: args["book-title"] ?? "",
  pages: formatPages(pages),
  unit: unit === null ? "" : String(unit),
};

walk(target);

const projectPath = join(target, "project.json");
const project = JSON.parse(readFileSync(projectPath, "utf8"));
project.slug = slug;
project.title = args.title;
project.curriculum.stage = stage.key;
project.curriculum.grade = gradeKey;
project.curriculum.semester = semester.key;
project.curriculum.subject = subject.key;
project.curriculum.unit = unit;
project.source.book = args.book ?? "";
project.source.pages = pages;

const projectText = JSON.stringify(project, null, 2);
if (projectText.includes("{{")) fail("بقيت رموز غير مستبدلة في project.json");
writeFileSync(projectPath, `${projectText}\n`);

const sourcesPath = join(target, "source", "sources.json");
const sources = JSON.parse(readFileSync(sourcesPath, "utf8"));
sources.book = args.book ?? "";
sources.book_title = args["book-title"] ?? "";
sources.pages = pages;
const sourcesText = JSON.stringify(sources, null, 2);
if (sourcesText.includes("{{")) fail("بقيت رموز غير مستبدلة في source/sources.json");
writeFileSync(sourcesPath, `${sourcesText}\n`);

const statePath = join(target, "state.json");
if (!existsSync(statePath)) {
  writeFileSync(statePath, readFileSync(join(TEMPLATE, "state.example.json"), "utf8"));
}

rmSync(join(target, "state.example.json"), { force: true });

console.log(`✓ أُنشئ المشروع: projects/${slug}`);
console.log(`  الملفات: ${readdirSync(target).join(", ")}`);
console.log(`\nالخطوة التالية:`);
console.log(`  1) اكتب خطة الفقرات في projects/${slug}/source/plan.json`);
console.log(`  2) node scripts/scaffold.mjs ${slug}`);
