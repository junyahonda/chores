# Chore Chart

A phone-friendly household chore chart. Add your people and chores, then use the
arrows to see who’s assigned each week. The chart assigns chores in order and
moves each chore to the next person every Monday.

Use **Copy share link** to send your chart, or **Share** on supported phones.
Share links open to the week you were viewing.
There’s no account or server-side storage: the people, chores, and rotation
start are saved in the link’s URL fragment. Anyone with the link can read it.
Edits don’t change links you’ve already sent, so share a fresh link after editing.
After the first online load, you can reopen the chart’s link offline on the same
device. In supported browsers you can also install Chore Chart to your home screen.
Opening the app without a chart link restores the last chart used in that browser.

## Run locally

```sh
python3 -m http.server 8000
```

Open <http://localhost:8000>. There is no build step or dependency install.
Run the tests with Node.js 24 using `node --test`.

## Deploy

GitHub Actions tests pull requests and deploys passing changes on `main` to
GitHub Pages. Configure Pages via the GitHub API, in this order: set the build
type to `workflow`, set the custom domain to `chores.junyahonda.com`, then
enforce HTTPS once its certificate is available. The DNS record is a CNAME
from `chores` to `junyahonda.github.io`.
