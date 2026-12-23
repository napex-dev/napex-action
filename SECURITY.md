# Security

Report a vulnerability privately through [GitHub's form](https://github.com/napex-dev/napex-action/security/advisories/new), not in an issue.

Fixes go into the latest 1.x release, which `@v1` points to.

## What the Action does on your runner

- It reads no org and asks for no secrets. `contents: read`, for the checkout, is the only permission a workflow has to give.
- It installs `@napex/cli` from npm into a temporary folder and runs no install scripts.
- Its inputs reach the scripts as environment variables, never as part of a script.
- The one action it uses, `actions/setup-node`, is pinned to a commit.
- Release tags such as `v1.0.0` never move. `v1` moves with each release. To fix every byte of the Action, use a commit SHA, and name a `version` of Napex.
