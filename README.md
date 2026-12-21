# @dnbhq/cspell-config

Shared CSpell configuration and dictionary for DNBHQ projects.

* [Installation](#installation)
* [Usage](#usage)
* [What the config does](#what-the-config-does)
  * [British spelling](#british-spelling)
  * [Shared dictionary](#shared-dictionary)
  * [Ignored paths](#ignored-paths)
* [Local settings](#local-settings)
* [Release](#release)

## Installation

```bash
npm install --save-dev @dnbhq/cspell-config cspell
```

The config supports CSpell `>=10.0.0 <11`.

## Usage

Create `cspell.json` in the root of the consuming project:

```json
{
  "$schema": "https://raw.githubusercontent.com/streetsidesoftware/cspell/main/cspell.schema.json",
  "version": "0.2",
  "import": ["@dnbhq/cspell-config"],
  "words": ["projectSpecificTerm"]
}
```

Add a script to `package.json`, and run it from the project root:

```json
{
  "scripts": {
    "spellcheck": "cspell lint --no-progress ."
  }
}
```

## What the config does

### British spelling

We write British English. The config applies this rule in two steps:

* `language` is `en-GB`. CSpell then uses its bundled British dictionary instead of the American one.
* `flagWords` rejects common American spellings in Markdown and MDX files, and suggests the British spelling. This is necessary because the software dictionaries in CSpell accept words such as `color` and `center`.

The `flagWords` list does not apply to source code, because APIs and CSS use American spelling. For the same reason, CSpell does not check inline code and fenced code blocks in Markdown.

The list also rejects common `-ize` and `-yze` words, such as `organize` and `analyze`. The British dictionary accepts `-ize` endings, but we write `-ise`. CSpell cannot reject an ending in general, so a word that is not in the list can still pass. Add missing words to `flagWords` in `config.json`.

### Shared dictionary

`dict/terms.txt` contains names, places, tools, and technical terms that more than one project uses. Keep terms that only one project uses in that project.

### Ignored paths

The config ignores `.git`, `node_modules`, `dist`, `package-lock.json`, and `CHANGELOG.md`.

`globRoot` is `${cwd}`, so these paths apply to the directory in which CSpell runs. Without this setting, CSpell resolves them relative to the installed package, and they have no effect in the consuming project.

## Local settings

CSpell loads imported files first and the project file last:

* Lists such as `words`, `ignorePaths`, and `dictionaries` are merged.
* Single values such as `language` are replaced by the project value.
* Dictionary paths are relative to the file that defines them.

To permit a flagged word, add it to `ignoreWords`. The `words` list does not override `flagWords`. To disable the shared dictionary, add its name with a `!` prefix:

```json
{
  "version": "0.2",
  "import": ["@dnbhq/cspell-config"],
  "ignoreWords": ["center"],
  "dictionaries": ["!dnbhq-terms"]
}
```

To add a project dictionary, define it in the project file:

```json
{
  "version": "0.2",
  "import": ["@dnbhq/cspell-config"],
  "dictionaryDefinitions": [
    {
      "name": "project-words",
      "path": "./.vscode/dictionary.txt",
      "addWords": true
    }
  ],
  "dictionaries": ["project-words"]
}
```

## Release

Run `npm run release:dry` for a preview, and `npm run release` for a release. `release-it` creates the changelog from the commit messages, which must follow Conventional Commits.

The `Publish package` GitHub Actions workflow publishes to npm when a `v*` tag is pushed.
