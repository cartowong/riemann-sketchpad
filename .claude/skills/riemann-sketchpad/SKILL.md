---
name: riemann-sketchpad
description: Project skills for Riemann Sketchpad. Supports 4 actions — "deploy app" (version release: commit, PR, merge, tag and installer build in one go), "export diagram" (headless PNG/SVG/PDF), "merge pr" (merge release PR and push tag), "update screenshot" (copy app screenshot to GitHub Pages). Use when user says "deploy", "release", "cut a release", "export diagram", "merge release", "merge release pr", "update screenshot", or invokes /riemann-sketchpad.
allowed-tools: Bash(git tag *) Bash(git add *) Bash(git commit *) Bash(git push *) Bash(gh pr *) Bash(./gradlew *) Bash(ls *) Bash(git checkout *) Bash(git pull *) Bash(git branch *) Bash(git diff *) Bash(git log *) Bash(git status *) Bash(cp *) Bash(gh run *)
---

# Riemann Sketchpad

## Routing

Parse the user's input after the skill name to determine which action to run:

| Keywords | Action |
|----------|--------|
| "deploy", "release" | [Deploy App](#deploy-app) |
| "export" | [Export Diagram](#export-diagram) |
| "merge" | [Merge Release PR](#merge-release-pr) |
| "update screenshot", "screenshot" | [Update Screenshot](#update-screenshot) |

If the action is ambiguous or not provided, ask the user which action they want.

Pass any remaining text after the action keywords as input to that action (e.g. `/riemann-sketchpad deploy app as version 1.2.3` passes version `1.2.3` to Deploy App).

## Shared Principles

These apply to **Deploy App**:

- **No absolute paths.** Every path written to tracked files must be relative to the project root. Never write absolute filesystem paths (e.g. `/Users/...` or `/home/...`).
- **Minimal, accurate updates.** Only change what is needed. Don't rewrite sections that are already correct.
- **Run tests before committing.** Run `./gradlew clean test`. If any test fails, **stop** and report the failures. Do not commit or tag.

---

## Deploy App

Cut a versioned release end to end: bump version, update docs, commit, open the release PR, merge it once CI passes, push the tag from `main` (which builds the installers), and clean up the release branch. The user invoking Deploy App is the go-ahead for all of it, including merging and pushing the tag; do not stop to ask in between unless a step below says to.

### Inputs

Requires a **version number** (e.g. `1.0.1`, `1.1.0`, `2.0.0`).

- If the user did not provide a version number, **ask for one before proceeding**.
- Format: `<major>.<minor>.<patch>`, no `v` prefix in code (git tag uses `v` prefix).

### Version validation

1. Read the current version from `APP_VERSION` in `src/main/kotlin/riemannsketchpad/Main.kt`.
2. Compare the requested version to the current version using semver ordering:
   - **Requested < current**: warn the user that this is a downgrade and ask for confirmation.
   - **Requested == current**: check if git tag `v<version>` already exists (`git tag -l "v<version>"`). If it does, **stop** — the version is already released. If the tag does not exist, skip step 1 and run steps 2–8 (in step 2, date an existing `[<version>] - Unreleased` heading instead of adding a new section).
   - **Requested > current**: proceed with the full flow below.

### Release flow (version > current)

#### 1. Bump APP_VERSION

Edit `src/main/kotlin/riemannsketchpad/Main.kt` — change the `APP_VERSION` constant to the new version string.

#### 2. Update CHANGELOG.md

- Read `docs/CHANGELOG.md`.
- Add a new `## [<version>] - <today's date YYYY-MM-DD>` section **above** the previous version entry.
- Populate from `git log` (last tag to HEAD) and `git diff`/`git status` (uncommitted changes).
- Group under `### Added`, `### Changed`, `### Fixed`, or `### Removed` (omit empty subsections).
- Do NOT alter existing version entries.

#### 3. Review spec and handoff

- Read `docs/SPEC.md` and `docs/HANDOFF.md`.
- Check whether recent changes have caused either to become stale:
  - New features or behavior not yet documented.
  - Sections that describe behavior differently from the current implementation.
  - Outdated build state, test counts, or architecture notes.
- If updates are needed, make them. If everything is current, skip.

#### 4. Update screenshot

Copy the application screenshot to the GitHub Pages site:

```
cp assets/riemannSketchpad.png docs/images/screenshot.png
```

#### 5. Run tests

Run `./gradlew clean test`. If any test fails, **stop the release** and report failures.

#### 6. Git tag and commit

- If on `main` or a branch other than `release/<version>`, create the release branch first: `git checkout -b release/<version>`. (Merge Release PR only finds `release/*` branches, and the tag must later be pushed from `main`.)
- Stage all changed files by name. Never stage gitignored files (e.g. `custom/`).
- Commit with message: `Release v<version>`

#### 7. Push and release

Check which branch you are on (`git branch --show-current`).

- Push the branch: `git push -u origin release/<version>`
- Create a pull request: `gh pr create --base main --title "Release v<version>" --body "<brief description>"`
- Then carry straight on with [Merge Release PR](#merge-release-pr) steps 2–6 for this PR (no need to find or confirm it), including waiting for CI. Delete the release branch in step 6 without asking: it is merged, and `git branch -d` refuses an unmerged branch.
- **IMPORTANT — tag must be pushed from `main`.** Never tag the release branch; the release tag must point to the merge commit on `main` and be pushed from `main`.

#### 8. Report

Give the user the PR link, the tag, and the release workflow run with its result, and the GitHub Release link once it exists (`gh release view v<version> --json url`).

---

## Export Diagram

Headless export of a diagram file to 6 files (2 modes x 3 formats).

### Inputs

- **Diagram path** (required): path to a `.json` diagram file.
- **Output directory** (optional, default `exports/`): where to write the exported files.

If the user did not provide a diagram path, **ask for one before proceeding**.

### Steps

1. Verify the diagram file exists.
2. Run the headless export:
   ```
   ./gradlew run --args="--export <diagram-path> <output-dir>"
   ```
3. Verify output with `ls -la <output-dir>/`. Expect 6 non-zero-size files:
   - `<name>_canvas.png`, `<name>_canvas.svg`, `<name>_canvas.pdf`
   - `<name>_custom.png`, `<name>_custom.svg`, `<name>_custom.pdf`

   If stderr shows a "PDF label font has no glyph" warning, tell the user which characters were replaced with `?` in the PDFs.
4. Report the results to the user.

---

## Merge Release PR

Merge a release PR, push the release tag from `main`, and clean up the release branch. This is the second half of the release workflow — it picks up after **Deploy App** has committed the version bump and opened a PR.

### Steps

#### 1. Find the release PR

Find open PRs from `release/*` branches (`--head` needs an exact branch name, so filter instead):

```
gh pr list --state open --json number,title,headRefName --jq '.[] | select(.headRefName | startswith("release/"))'
```

- If **no release PR is found**, tell the user and stop.
- If **multiple release PRs are found**, list them and ask which one to merge.
- If **exactly one** is found, confirm it with the user (show PR number, title, branch name) before proceeding.

#### 2. Wait for CI, then merge the PR

```
gh pr checks <number> --watch --interval 20
```

If any check fails, **stop** and report it: do not merge with failing checks (the Windows job guards the SVG goldens' line endings). When all pass:

```
gh pr merge <number> --merge --admin
```

If the merge fails, report the error and stop.

#### 3. Switch to main and pull

```
git checkout main
git pull
```

#### 4. Create and push the release tag

Extract the version number from the PR title (expected format: `Release v<version>`). Then:

```
git tag -a v<version> -m "Release v<version>"
git push --follow-tags
```

Pushing the `v*` tag triggers the GitHub Actions release workflow (`.github/workflows/release.yml`), which builds macOS (.dmg) and Windows (.msi) installers and creates a GitHub Release with them attached.

#### 5. Watch the release workflow

The run can take a few seconds to appear. Find it with `gh run list --workflow release.yml --limit 1` (its branch column shows `v<version>`), then `gh run watch <run-id> --exit-status`. If it fails, report the failing job (`gh run view <run-id> --log-failed`) and stop; do not delete or move the tag without asking. On success, report the GitHub Release link (`gh release view v<version> --json url`).

#### 6. Clean up the release branch

**Ask the user for confirmation** before deleting. Show the branch name.

If confirmed:

```
git branch -d release/<version>
git push origin --delete release/<version>
```

If declined, skip this step.

---

## Update Screenshot

Copy the application screenshot from `assets/riemannSketchpad.png` to `docs/images/screenshot.png` for the GitHub Pages site.

### Steps

1. Verify `assets/riemannSketchpad.png` exists.
2. Copy:
   ```
   cp assets/riemannSketchpad.png docs/images/screenshot.png
   ```
3. Confirm the copy succeeded with `ls -la docs/images/screenshot.png`.
4. Tell the user the screenshot has been updated. Remind them to commit if they want to persist the change.
