# GitHub profile cards

Copy the project files into the root of your public profile repository,
`nghianghichcode/nghianghichcode`, then commit them, including `package-lock.json`
and the generated cards.

Edit `profile/config.json` to update your profile copy, photo settings, projects
and links. Blank Instagram, LinkedIn and Email destinations appear as inactive
buttons. Use an HTTPS URL or a `mailto:` URL for email. To swap the photo, point
`photo` to a repository-relative image and set `photoCrop` to its face bounds,
or remove the crop to use Sharp's attention crop. The background threshold is
optional. Remove `photoForeground` when changing photos to clear the
outline tuned for the bundled avatar.

With Node.js 22 or newer, run:

```sh
npm ci
npm run fetch
npm run render
python3 -m http.server 8000
```

Open <http://localhost:8000/preview.html> to see both themes. The GitHub workflow
uses its built-in token. For a live fetch on your own machine, supply
`GITHUB_TOKEN` in your environment. Without a token, rendering uses the saved
cache when available or labels the affected cards “Sample data.”

Commits, PRs, issues and streaks follow GitHub's contribution-calendar window.
Stars, repositories and language bytes cover public repositories owned by
the configured account. Language percentages are rounded to fill 100 squares.
