# Deployment and release guide

## Cloudflare Pages via GitHub

1. Push this project to a GitHub repository you control (private is suitable).
2. In Cloudflare, create a Pages project connected to that repository.
3. Set framework preset to **Vite**, build command to `npm run build`, and output directory to `dist`. No environment variables are required.
4. Deploy the production branch. Cloudflare creates preview deployments for other branches/PRs.
5. Verify desktop and 360px mobile layouts, run the deployed URL on a phone, then retain the previous successful deployment as the rollback point.
6. To roll back, use Cloudflare Pages deployment history and select **Rollback** on the last known-good production deployment. Reverting the Git commit and pushing is the auditable source rollback.

No ChatGPT Sites deployment is used. Static output has no server-side runtime and needs no AI service.

## Versioned release

After the pull request is reviewed and explicitly approved for merge, merge it to `main`. The repository's versioned-release GitHub Actions workflow runs when `package.json` changes on `main` (or by an explicitly approved manual workflow dispatch). It reads the synchronized package version, runs tests and build, creates the immutable `v<version>` tag if it does not already exist, then publishes the GitHub Release. Do not manually create a duplicate tag. A pre-existing version tag causes tag creation and release verification to be skipped by the workflow; never move or replace an existing tag.

GitHub release publication and Cloudflare Pages production deployment are separate outcomes. Confirm each after the approved merge, and retain the last successful production deployment as the site rollback point. Source rollback uses a repair branch from the existing release tag and a reviewed pull request; do not rewrite shared history.
