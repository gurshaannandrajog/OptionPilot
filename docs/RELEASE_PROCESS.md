# OptionPilot release and rollback process

OptionPilot is an incremental project: edit the existing checkout, rather than creating a new ZIP/project for every iteration.

## Existing stable baseline

- The remote v2.0.0 tag resolves to the calculator merge `bdf8a642d7ff2e1faf4130df07543edbf9434785`. See [project status](PROJECT_STATUS.md) for verification details.
- v1.0.0: released from commit `778cdf042ddf8cc737d4d102c132cdda5f9ea9d4`.
- Production branch: `main`.
- Cloudflare Pages deploys from `main`.

## Develop safely

```powershell
git switch main
git pull --ff-only origin main
git switch -c feature/your-iteration
```

Run `npm test` and `npm run build` on the feature branch. Obtain explicit approval before committing, pushing, opening a pull request, merging, deploying, or publishing a release. The existing CI workflow verifies tests and build. Review its changes and preview before merging.

## v3.0.0 release approval

On 14 December 2026, the owner approved Stage A after Documentation Milestone A and the independent **Go**. The owner accepted all five [documented limitations and verification conditions](VERIFICATION.md#remaining-limitations-accepted-by-the-owner). Stage A covers the feature-branch version bump, commit, push, pull request, GitHub CI and Cloudflare Pages preview verification. Production remains on v2.0.0. A separate Stage B approval is required before merging to `main`, deploying to production, creating the `v3.0.0` tag or publishing the GitHub Release.

## Back up each completed iteration

For the next released iteration, bump the version number on its feature branch, including the lockfile:

```powershell
$optionPilotReleaseVersion = Read-Host 'Approved release version'
npm version $optionPilotReleaseVersion --no-git-tag-version
npm test
npm run build
git add package.json package-lock.json
git commit -m "Version OptionPilot $optionPilotReleaseVersion"
```

Merge the completed pull request to `main`. The versioned-release GitHub Actions workflow runs when `package.json` changes on `main`. It verifies tests/build, creates the version tag (such as `v2.0.0`) and publishes a GitHub Release. GitHub provides a ZIP and tarball for the tagged source. It doesn't move an existing tag. You can also invoke this workflow manually from GitHub Actions.

Only completed releases require version bumps; daily development commits can remain on a feature branch.

## Rollback

- For an immediate website-only recovery, select an earlier eligible Cloudflare Pages production deployment and use Rollback. Retention limits can apply.
- For restoring the source code, create a new repair branch from the older Git tag (`git switch -c restore-v1 v1.0.0`), inspect what must be retained and open a pull request. Avoid rewriting shared `main` history.
- For independent backup protection, download each GitHub Release source ZIP and keep it outside GitHub (e.g. an external drive).

The production deployment and GitHub Release are separate: successful tagging doesn't itself guarantee a successful Cloudflare deployment. Verify both.
