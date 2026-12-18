# OptionPilot release and rollback process

OptionPilot is an incremental project: edit the existing checkout, rather than creating a new ZIP/project for every iteration.

## Release and rollback baselines

- The latest recorded production release is `v3.2.0` at `05081a686c04d61a39ec1ee67a415de62c90acc7`. `v3.1.0` is its rollback baseline. See [Stage B verification](VERIFICATION.md#v320-stage-b-production-verification).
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

On 14 December 2026, the owner approved Stage A after Documentation Milestone A and the independent **Go**. The owner accepted all five [documented limitations and verification conditions](VERIFICATION.md#remaining-limitations-accepted-by-the-owner). Stage A covers the feature-branch version bump, commit, push, pull request, GitHub CI and Cloudflare Pages preview verification. The owner separately approved Stage B on 14 December 2026. PR #3 merged to `main`, and the existing workflows deployed the site, tagged `v3.0.0` and published the GitHub Release. [Stage B verification](VERIFICATION.md#v300-stage-b-production-verification) records the production checks and v2.0.0 rollback references.

## Back up each completed iteration

### v3.1.0 Stage A authorization

On 15 December 2026 the owner accepted Increments 1A and 1B, the combined independent Go recommendation, the documented limitations and deferral of both low-priority findings. Stage A authorizes the v3.1.0 candidate commit, feature branch push, pull request, CI and hosted Cloudflare preview verification. Stage B separately controls the production merge, deployment, tag and GitHub Release. Production and rollback references are recorded in the [v3.0.0 production verification](VERIFICATION.md#v300-stage-b-production-verification). [v3.1.0 Stage A evidence](VERIFICATION.md#v310-stage-a)

### v3.1.0 Stage B release

The owner authorized PR #4 at approved head `da8c1ad` on 15 December 2026. The merge, main CI, Cloudflare deployment and automatic GitHub tag and release passed. The v3.0.0 tag and deployment remain the rollback references. [Stage B verification](VERIFICATION.md#v310-stage-b-production-verification)

### v3.2.0 Stage A authorization

On 16 December 2026 the owner accepted Increment 1C following desktop acceptance, independent **Go** (with `AUD-011–016` closed and `AUD-012` final storage confirmation), and the [accepted limitations](REQUIREMENTS_CHANGE_REGISTER.md#increment-1c-stage-a-acceptance-and-deferred-next-batch-requirements). Stage A authorizes the `3.2.0` version bump on `feature/increment-01c-design-system`, complete release regression verification, branch commit and push, pull request targeting `main`, GitHub CI verification, and Cloudflare Pages hosted preview verification. At the Stage A decision, `v3.1.0` (`2673d7d3`) was the live production release and designated rollback baseline. Production integration required separate Stage B approval.

### v3.2.0 Stage B release

The owner authorized PR #5 at approved head `04c4f66c3f34aaad128f2c91bae15f60cd17a2b3` on 16 December 2026 after accepting the hosted preview (`https://21e14a1e.optionpilot-e2c.pages.dev`). PR #5 merged at `05081a686c04d61a39ec1ee67a415de62c90acc7`. Main CI (`49627456563`) and Cloudflare production deployment (`https://d3c6da3d.optionpilot-e2c.pages.dev`) passed. The release workflow (`49627456655`) created the `v3.2.0` tag and published the GitHub Release. The `v3.1.0` tag (`2673d7d3ba783d1ed3c24857562ee9788bc06520`) and deployment (`https://cbf95699.optionpilot-e2c.pages.dev`) remain the rollback references. [Stage B verification](VERIFICATION.md#v320-stage-b-production-verification)

### Version and release procedure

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
