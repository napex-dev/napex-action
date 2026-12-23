# Contributing

Bugs in how Apex runs belong in [napex](https://github.com/napex-dev/napex/issues). This repository holds only the GitHub Action around it.

## Where things are

| Path | What it does |
| --- | --- |
| `action.yml` | The inputs, the outputs and the steps |
| `src/main.mjs` | Runs `napex test`, sets the outputs, writes the summary |
| `src/args.mjs` | Splits the `args` input into words |
| `src/junit.mjs`, `src/lcov.mjs` | Read the two report files |
| `src/summary.mjs` | Makes the job summary |
| `test/projects/` | The small Salesforce projects that CI runs the Action on |

The scripts have no dependencies and no build step: what is in the repository is what runs.

## Making a change

1. Run `npm test`. It needs Node.js 24 or newer and no install.
2. Open a pull request. CI runs the Action on Linux, Windows and macOS, and the pull request can merge when `CI passed` is green.

Never pass an input to a script with `${{ }}` inside `run`. Give it as an environment variable.

## Releasing

An admin tags a commit on `main` and pushes the tag:

```sh
git tag v1.2.3 && git push origin v1.2.3
```

[release.yml](.github/workflows/release.yml) runs CI, makes the GitHub release and moves `v1`. A change that breaks a workflow that uses the Action needs a new major version.
