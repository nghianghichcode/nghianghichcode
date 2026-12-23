import { mkdir, readFile, rename, writeFile } from "node:fs/promises";

const token = process.env.GITHUB_TOKEN?.trim();
if (!token) {
  console.log(
    "No GITHUB_TOKEN. Rendering will use cached data or labeled samples.",
  );
  process.exit(0);
}

const { username } = JSON.parse(
  await readFile(new URL("./config.json", import.meta.url)),
);
const query = `
  query Profile($login: String!, $cursor: String) {
    user(login: $login) {
      followers { totalCount }
      contributionsCollection {
        totalCommitContributions
        totalPullRequestContributions
        totalIssueContributions
        contributionCalendar {
          totalContributions
          weeks { contributionDays { date contributionCount weekday } }
        }
      }
      repositories(first: 100, after: $cursor, ownerAffiliations: OWNER, privacy: PUBLIC) {
        totalCount
        pageInfo { hasNextPage endCursor }
        nodes {
          name
          url
          stargazerCount
          languages(first: 100) { edges { size node { name color } } }
        }
      }
    }
  }
`;

let cursor = null;
let user;
const repositories = [];
do {
  const response = await fetch("https://api.github.com/graphql", {
    method: "POST",
    headers: {
      Authorization: `Bearer ${token}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({ query, variables: { login: username, cursor } }),
    signal: AbortSignal.timeout(45_000),
  });
  const result = await response.json();
  if (!response.ok || result.errors || !result.data?.user) {
    const detail = result.errors?.map((error) => error.message).join(", ");
    throw new Error(
      `GitHub GraphQL request failed (${response.status}): ${detail ?? username}`,
    );
  }

  user ??= result.data.user;
  const page = result.data.user.repositories;
  repositories.push(...page.nodes);
  cursor = page.pageInfo.hasNextPage ? page.pageInfo.endCursor : null;
} while (cursor);

const languages = Object.create(null);
for (const repository of repositories) {
  for (const { size, node } of repository.languages.edges) {
    languages[node.name] ??= { size: 0, color: node.color };
    languages[node.name].size += size;
  }
}

const activity = user.contributionsCollection;
const data = {
  username,
  commits: activity.totalCommitContributions,
  prs: activity.totalPullRequestContributions,
  issues: activity.totalIssueContributions,
  stars: repositories.reduce((sum, repo) => sum + repo.stargazerCount, 0),
  repos: user.repositories.totalCount,
  followers: user.followers.totalCount,
  total: activity.contributionCalendar.totalContributions,
  weeks: activity.contributionCalendar.weeks,
  languages,
  repositories,
};

await mkdir(new URL("./data/", import.meta.url), { recursive: true });
const cache = new URL("./data/github.json", import.meta.url);
const temporaryCache = new URL(
  `./data/github-${process.pid}.tmp`,
  import.meta.url,
);
await writeFile(temporaryCache, JSON.stringify(data, null, 2) + "\n");
await rename(temporaryCache, cache);
console.log(`Fetched GitHub data for @${username}.`);
