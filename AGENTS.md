# AGENTS.md

Canonical, agent-independent instructions for working in the `@dnbhq/cspell-config` repository.

## Purpose

This repository publishes a shared CSpell configuration (`config.json`) and dictionary (`dict/terms.txt`). Changes affect every consuming project. Treat them as consumer-facing API changes, and update `README.md` when behaviour changes.

## Environment

* Package manager: npm.
* Module system: ESM.
* Node.js: the version in `.nvmrc`.

## Quality gates

* Run `npm test` before you commit. It runs Biome, markdownlint, CSpell, and the tests.
* The tests in `test/` install the published files into a temporary project and import the config by package name. Add a test when you change the behaviour of the config.

## Editing the shared config

* Keep `globRoot` set to `${cwd}`. Without it, `ignorePaths` has no effect in consuming projects.
* Add a term to `dict/terms.txt` only if more than one project uses it and CSpell does not know it. Keep each section sorted.
* Add only unambiguous American spellings and `-ize` words to `flagWords`, in the format `american->british`. Do not add words that are also correct in British English, such as `license` (verb) or `program` (software).
* If CSpell does not know the British form that a `flagWords` entry suggests, add that form to the last section of `dict/terms.txt`. The tests check this.
* `cspell.config.json` contains the settings for this repository only. It is not published.

## Commit and release conventions

* Commit messages must follow Conventional Commits.
* Create releases with `npm run release`. Never publish to npm manually; the `Publish package` workflow publishes when a `v*` tag is pushed.
