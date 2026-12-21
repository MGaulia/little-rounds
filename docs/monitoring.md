# Check the live game

[Check live game](../.github/workflows/monitor.yml) opens [playlittlerounds.com](https://playlittlerounds.com/) in a fresh headless Chrome session every six hours at 00:23, 06:23, 12:23 and 18:23 UTC. [Publish game](../.github/workflows/pages.yml) also calls this check after a successful deployment from main. Open the **verify** job in the publishing run to see its result. To run the check separately, open **Actions → Check live game → Run workflow** on main.

The check opens Daily and Clinic Q&A without making a guess or choosing an answer. It checks the homepage and each public article over HTTPS, verifies the articles’ canonical URLs and sitemap entries, and checks the question catalog against the file hash and IDs published in the homepage. An uncaught script error or a failed site request can also fail the check. The browser session closes after each attempt. No player data, analytics script, external monitoring service or API key is involved.

## Read a result

Open a run’s summary for a mobile timing sample. It includes the homepage’s time to first byte, first contentful paint, largest contentful paint, load time and compressed HTML size. Daily and Clinic timings include Playwright’s click and the wait for usable controls. A paint measurement may be unavailable if the browser hasn’t reported it yet.

Compare several runs. This is one 390 × 844 browser on an unthrottled GitHub runner. Times vary with the runner and network and are informational. The check can catch a stale catalog relative to the homepage, but an internally consistent old deployment can still pass.

## Failures and alerts

A failed site check retries once after 20 seconds with a new browser. A second failure turns the run red. Inspect the browser step log and check the named page or asset. This independent job cannot stop or roll back a deployment.

Enable **GitHub Settings → Notifications → Actions** and choose failed-workflow notifications. GitHub routes scheduled-run notifications to the relevant schedule owner. Anyone relying on alerts should confirm their own notification settings and monitor the Actions history. Schedules can run late, and GitHub can disable scheduled workflows after 60 days of inactivity in a public repository. Short outages between checks can go undetected.

## Run locally

Use Node 22.12 or newer. Run these commands from the repository root.

```sh
npm ci --ignore-scripts --no-audit --no-fund
npx playwright install chromium
node scripts/check_live.cjs
```

With Chrome or Chromium already installed, skip the download and set `PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH` to its absolute path. The script always checks production.
