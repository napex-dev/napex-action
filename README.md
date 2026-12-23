<div align="center">

<picture>
  <source media="(prefers-color-scheme: dark)" srcset="https://raw.githubusercontent.com/napex-dev/.github/main/profile/logo-dark.svg">
  <img src="https://raw.githubusercontent.com/napex-dev/.github/main/profile/logo.svg" alt="Napex" width="320">
</picture>

<h3>Run Apex tests in GitHub Actions. No org, no login, no secrets.</h3>

<p>
  <a href="https://github.com/napex-dev/napex-action/actions/workflows/ci.yml"><img alt="CI" src="https://github.com/napex-dev/napex-action/actions/workflows/ci.yml/badge.svg?branch=main"></a>
  <a href="https://github.com/napex-dev/napex-action/releases/latest"><img alt="Latest release" src="https://img.shields.io/github/v/release/napex-dev/napex-action?style=flat-square&color=25744A"></a>
  <a href="LICENSE"><img alt="License: Apache-2.0" src="https://img.shields.io/badge/license-Apache--2.0-77786F?style=flat-square"></a>
</p>

</div>

[Napex](https://github.com/napex-dev/napex) runs Apex and its tests in memory, without a deploy. This Action installs it, runs your tests, and shows failures and coverage on the page of the workflow run.

Napex is pre-alpha and does not cover all of Apex yet: [what it covers](https://github.com/napex-dev/napex/blob/main/docs/coverage.md).

## Usage

Save this as `.github/workflows/apex-tests.yml` in your Salesforce project:

```yaml
name: Apex tests
on: pull_request

permissions:
  contents: read

jobs:
  test:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v7
      - uses: napex-dev/napex-action@v1
        with:
          version: 0.1.1
```

Name a `version`, so that a new release of Napex cannot turn a pull request red. [All versions](https://www.npmjs.com/package/@napex/cli?activeTab=versions) are on npm.

## Inputs

| Input | Default | What it is |
| --- | --- | --- |
| `version` | `latest` | The version of [`@napex/cli`](https://www.npmjs.com/package/@napex/cli) to install |
| `args` | `--all` | What to give [`napex test`](https://github.com/napex-dev/napex/blob/main/docs/cli.md). Your value replaces `--all` |
| `working-directory` | `.` | The folder of the Salesforce project, when it is not the root of the repository |

Quotes in `args` group words, as in a shell, but nothing is expanded: `$HOME` and `*` stay as they are. Leave out `--junit` and `--lcov`, which the Action adds itself.

## Outputs

| Output | What it is |
| --- | --- |
| `junit` | The path of the JUnit file: one suite per test class, one case per method |
| `lcov` | The path of the LCOV file: line coverage, with paths from the project folder |

Both are written when tests fail too. An output is empty when Napex could not start and wrote no file.

## Examples

### Upload the report files

`!cancelled()` runs the step after failed tests too.

```yaml
      - uses: napex-dev/napex-action@v1
        id: napex
        with:
          version: 0.1.1
      - uses: actions/upload-artifact@v7
        if: ${{ !cancelled() }}
        with:
          name: apex-test-reports
          path: |
            ${{ steps.napex.outputs.junit }}
            ${{ steps.napex.outputs.lcov }}
```

### Let Gaps pass

A Gap is something Napex cannot run yet: the test stops with `not implemented: <feature>`. By default it fails the job, so a green job means that every test passed. With `--allow-gaps`, only real failures fail it, and the summary still lists the Gaps.

```yaml
        with:
          version: 0.1.1
          args: --all --allow-gaps
```

### Require code coverage

```yaml
        with:
          version: 0.1.1
          args: --all --min-coverage 75
```

### Set the org's settings

The org's settings are flags. They can also stand in a [`.napexrc`](https://github.com/napex-dev/napex/blob/main/docs/configuration.md) in your project, and then your own machine and CI use the same ones.

```yaml
        with:
          version: 0.1.1
          args: --all --person-accounts --locale da_DK --timezone Europe/Copenhagen
```

## Good to know

- **Runners.** It is tested on GitHub's Linux, Windows and macOS runners. A self-hosted runner needs `bash`.
- **Node.js.** The Action sets up Node.js 26, and later steps in the same job get it too. If they need another version, run `actions/setup-node` after this Action.
- **Your files.** Napex and the reports go in the runner's temporary folder. Nothing in your checkout changes.
- **Versions.** `@v1` is the latest 1.x release of the Action. Tags such as `@v1.0.0` never move. The version of the Action and the `version` of Napex are separate.

## Help

- A test gives another result than in your org, or stops with `not implemented`: [open an issue in napex](https://github.com/napex-dev/napex/issues).
- The Action itself does not work: [open an issue here](https://github.com/napex-dev/napex-action/issues).
- A security problem: [report it privately](SECURITY.md).

[Contributing](CONTRIBUTING.md) explains how to change the Action.

## License

[Apache-2.0](LICENSE)

<sub>Salesforce and Apex are trademarks of Salesforce, Inc. Napex is an independent project, not affiliated with or endorsed by Salesforce.</sub>
