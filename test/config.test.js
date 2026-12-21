import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import {
  cpSync,
  mkdirSync,
  mkdtempSync,
  readFileSync,
  rmSync,
  writeFileSync,
} from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";
import { after, before, test } from "node:test";
import { fileURLToPath } from "node:url";

const root = fileURLToPath(new URL("..", import.meta.url));
const cspell = join(root, "node_modules/cspell/bin.mjs");
const { files } = JSON.parse(readFileSync(join(root, "package.json"), "utf8"));

let project;

// Simulate a consuming project: the published files are below node_modules and the config is imported by package name.
before(() => {
  project = mkdtempSync(join(tmpdir(), "cspell-config-"));
  const target = join(project, "node_modules/@dnbhq/cspell-config");
  for (const file of [
    "package.json",
    ...files.filter((name) => /^(config|dict)/.test(name)),
  ]) {
    cpSync(join(root, file), join(target, file));
  }
});

after(() => rmSync(project, { recursive: true, force: true }));

/** Returns the reported words for one file in the consuming project. */
function check(file, content, settings = {}) {
  mkdirSync(dirname(join(project, file)), { recursive: true });
  writeFileSync(join(project, file), content);
  writeFileSync(
    join(project, "cspell.json"),
    JSON.stringify({
      version: "0.2",
      import: ["@dnbhq/cspell-config"],
      ...settings,
    }),
  );
  const args = [
    cspell,
    "lint",
    "--no-progress",
    "--no-summary",
    "--words-only",
    "--no-must-find-files",
    file,
  ];
  const { status, stdout, stderr } = spawnSync(process.execPath, args, {
    cwd: project,
    encoding: "utf8",
  });
  assert.equal(stderr, "");
  const words = stdout.split("\n").filter(Boolean);
  assert.equal(status, words.length ? 1 : 0);
  return words;
}

test("accepts British spelling and reports unknown words", () => {
  assert.deepEqual(
    check("a.md", "The colour and behaviour of the centre. Mispeled.\n"),
    ["Mispeled"],
  );
});

test("rejects American spelling in Markdown prose", () => {
  assert.deepEqual(check("a.md", "The color and Behavior of the center.\n"), [
    "color",
    "Behavior",
    "center",
  ]);
});

test("rejects every flagged word and accepts every suggestion", () => {
  const config = JSON.parse(readFileSync(join(root, "config.json"), "utf8"));
  const pairs = config.overrides[0].flagWords.map((entry) => entry.split("->"));
  const flagged = pairs.map(([word]) => word);
  assert.deepEqual(check("a.md", `${flagged.join("\n")}\n`), flagged);
  assert.deepEqual(
    check("a.md", `${pairs.map(([, word]) => word).join("\n")}\n`),
    [],
  );
});

test("ignores code in Markdown, but checks the prose after it", () => {
  const content =
    "Use `color: red`.\n\n```css\na { color: red; }\n```\n\nThe color.\n";
  assert.deepEqual(check("a.md", content), ["color"]);
});

test("accepts American identifiers in source code", () => {
  assert.deepEqual(
    check("a.js", "const color = element.style.backgroundColor;\n"),
    [],
  );
});

test("accepts the terms in the shared dictionary", () => {
  const terms = readFileSync(join(root, "dict/terms.txt"), "utf8").replaceAll(
    /^#.*$/gm,
    "",
  );
  assert.deepEqual(check("a.md", terms), []);
});

test("applies ignorePaths to the consuming project", () => {
  assert.deepEqual(check("dist/a.md", "Mispeled.\n"), []);
  assert.deepEqual(check("packages/b/CHANGELOG.md", "Mispeled.\n"), []);
});

test("lets a project add words, permit flagged words, and disable the dictionary", () => {
  assert.deepEqual(check("a.md", "Mispeled.\n", { words: ["mispeled"] }), []);
  assert.deepEqual(
    check("a.md", "The color.\n", { ignoreWords: ["color"] }),
    [],
  );
  assert.deepEqual(
    check("a.md", "Kollitsch\n", { dictionaries: ["!dnbhq-terms"] }),
    ["Kollitsch"],
  );
});
