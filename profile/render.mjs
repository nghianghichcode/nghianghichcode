import fs from "node:fs/promises";
import { createHash } from "node:crypto";
import sharp from "sharp";
import subsetFont from "subset-font";
import * as icons from "simple-icons";
import { createRequire } from "node:module";
import { fileURLToPath } from "node:url";
const root = fileURLToPath(new URL("../", import.meta.url));
process.chdir(root);
const c = JSON.parse(await fs.readFile("profile/config.json"));
await fs.mkdir("profile/cards", { recursive: true });
let data;
try {
  data = JSON.parse(await fs.readFile("profile/data/github.json"));
} catch (error) {
  if (error.code !== "ENOENT") throw error;
}
const sample = data?.username !== c.username;
if (sample) {
  const days = Array.from({ length: 365 }, (_, i) => ({
    date: new Date(Date.UTC(2025, 0, 5 + i)).toISOString().slice(0, 10),
    contributionCount: i % 11 < 3 ? 0 : ((i * 7) % 9) + 1,
  }));
  data = {
    commits: 420,
    prs: 18,
    issues: 12,
    stars: 36,
    repos: 8,
    total: days.reduce((s, d) => s + d.contributionCount, 0),
    weeks: Array.from({ length: 53 }, (_, i) => ({
      contributionDays: days.slice(i * 7, i * 7 + 7),
    })),
    languages: {
      Java: { size: 45, color: "#b07219" },
      JavaScript: { size: 30, color: "#f1e05a" },
      Python: { size: 15, color: "#3572A5" },
      CSS: { size: 10, color: "#563d7c" },
    },
  };
}
const require = createRequire(import.meta.url);
const fontStyle = await fs.readFile(
  require.resolve("@fontsource/jetbrains-mono/400.css"),
  "utf8",
);
const fontFiles = await Promise.all(
  [
    ...fontStyle.matchAll(
      /url\(\.\/([^)]*\.woff2)\)[^;]*;\s*unicode-range:\s*([^;]+);/g,
    ),
  ].map(async ([, file, ranges]) => ({
    bytes: await fs.readFile(
      require.resolve("@fontsource/jetbrains-mono/" + file),
    ),
    ranges: ranges.split(",").map((range) => {
      const [lo, hi = lo] = range.trim().slice(2).split("-");
      return [parseInt(lo, 16), parseInt(hi, 16)];
    }),
  })),
);
if (!fontFiles.length)
  throw new Error("JetBrains Mono font ranges could not be loaded.");

async function cardFont(text) {
  const glyphs = [...new Set([...text])];
  const faces = await Promise.all(
    fontFiles.map(async ({ bytes, ranges }) => {
      const selected = glyphs.filter((glyph) => {
        const point = glyph.codePointAt(0);
        return ranges.some(([lo, hi]) => point >= lo && point <= hi);
      });
      if (!selected.length) return "";
      const font = await subsetFont(bytes, selected.join(""), {
        targetFormat: "woff2",
      });
      const range = selected
        .map((glyph) => "U+" + glyph.codePointAt(0).toString(16))
        .join(",");
      return `@font-face{font-family:JB;src:url(data:font/woff2;base64,${font.toString("base64")}) format('woff2');unicode-range:${range}}`;
    }),
  );
  return faces.join("");
}
const iconBySlug = new Map(
  Object.values(icons).map((icon) => [icon.slug, icon]),
);
const iconAliases = { maven: "apachemaven" };
const languageColors = {
  Java: "#b07219",
  JavaScript: "#f1e05a",
  Python: "#3572A5",
  TypeScript: "#3178c6",
};
const safeLink = (value) =>
  /^(https:\/\/|mailto:)/i.test(value ?? "") ? value : "";
const normalizeName = (value) =>
  value
    .normalize("NFD")
    .replace(/\p{Mark}/gu, "")
    .replace(/[đĐ]/g, "D")
    .toUpperCase();
const name = normalizeName(c.name);
if (!/^[A-Z]{1,8}$/.test(name))
  throw new Error("Set name to 1–8 letters in profile/config.json.");
const esc = (s) =>
  String(s ?? "").replace(
    /[&<>"']/g,
    (x) =>
      ({
        "&": "&amp;",
        "<": "&lt;",
        ">": "&gt;",
        '"': "&quot;",
        "'": "&apos;",
      })[x],
  );
const glyph = {
  A: "01110/10001/10001/11111/10001/10001/10001",
  B: "11110/10001/10001/11110/10001/10001/11110",
  C: "01111/10000/10000/10000/10000/10000/01111",
  D: "11110/10001/10001/10001/10001/10001/11110",
  E: "11111/10000/10000/11110/10000/10000/11111",
  F: "11111/10000/10000/11110/10000/10000/10000",
  G: "01111/10000/10000/10111/10001/10001/01111",
  H: "10001/10001/10001/11111/10001/10001/10001",
  I: "11111/00100/00100/00100/00100/00100/11111",
  J: "00111/00010/00010/00010/10010/10010/01100",
  K: "10001/10010/10100/11000/10100/10010/10001",
  L: "10000/10000/10000/10000/10000/10000/11111",
  M: "10001/11011/10101/10101/10001/10001/10001",
  N: "10001/11001/10101/10011/10001/10001/10001",
  O: "01110/10001/10001/10001/10001/10001/01110",
  P: "11110/10001/10001/11110/10000/10000/10000",
  Q: "01110/10001/10001/10001/10101/10010/01101",
  R: "11110/10001/10001/11110/10100/10010/10001",
  S: "01111/10000/10000/01110/00001/00001/11110",
  T: "11111/00100/00100/00100/00100/00100/00100",
  U: "10001/10001/10001/10001/10001/10001/01110",
  V: "10001/10001/10001/10001/10001/01010/00100",
  W: "10001/10001/10001/10101/10101/11011/10001",
  X: "10001/10001/01010/00100/01010/10001/10001",
  Y: "10001/10001/01010/00100/00100/00100/00100",
  Z: "11111/00001/00010/00100/01000/10000/11111",
};
let photo;
if (c.photo) {
  const source = sharp(c.photo).rotate().toColourspace("srgb");
  if (c.photoCrop) source.extract(c.photoCrop);
  const rgba = await source
    .resize(40, 40, { fit: "cover", position: sharp.strategy.attention })
    .ensureAlpha()
    .raw()
    .toBuffer();
  const foreground = c.photoForeground;
  function inForeground(x, y) {
    if (!foreground?.length) return true;
    let inside = false;
    for (let i = 0; i < foreground.length; i++) {
      const [ax, ay] = foreground[i];
      const [bx, by] = foreground[(i + 1) % foreground.length];
      if (ay > y !== by > y && x < ax + ((bx - ax) * (y - ay)) / (by - ay)) {
        inside = !inside;
      }
    }
    return inside;
  }
  photo = Array.from({ length: 1600 }, (_, index) => {
    const offset = index * 4;
    return {
      luma:
        (rgba[offset] * 0.299 +
          rgba[offset + 1] * 0.587 +
          rgba[offset + 2] * 0.114) /
        255,
      empty:
        rgba[offset + 3] < 96 ||
        !inForeground(
          ((index % 40) + 0.5) / 40,
          (Math.floor(index / 40) + 0.5) / 40,
        ),
    };
  });

  if (Number.isFinite(c.photoBackgroundMaxLuma)) {
    // Remove only dark background connected to the crop's edge.
    const queue = [];
    function visit(x, y) {
      if (x < 0 || x >= 40 || y < 0 || y >= 40) return;
      const pixel = photo[y * 40 + x];
      if (pixel.empty || pixel.luma > c.photoBackgroundMaxLuma) return;
      pixel.empty = true;
      queue.push([x, y]);
    }
    for (let i = 0; i < 40; i++) {
      visit(i, 0);
      visit(i, 39);
      visit(0, i);
      visit(39, i);
    }
    for (const [x, y] of queue) {
      visit(x - 1, y);
      visit(x + 1, y);
      visit(x, y - 1);
      visit(x, y + 1);
    }
  }
}
const cards = [];
const themes = {
  light: [
    "#FBF3EC",
    "#EAD3CC",
    "#1E0B0C",
    "#7A5E5A",
    "#F1E2DD",
    "#F7C6BF",
    "#F08A80",
    "#E1141A",
    "#9A0B10",
  ],
  dark: [
    "#140A0B",
    "#2E1A1C",
    "#FBF3EC",
    "#A98F8B",
    "#24100F",
    "#5A0D12",
    "#9A1218",
    "#E1141A",
    "#FF5A5E",
  ],
};
for (const [mode, p] of Object.entries(themes)) {
  const [bg, border, fg, muted, ...sq] = p;
  let used = "";
  const t = (x, y, s, size = 24, color = fg, extra = "") => {
    used += String(s ?? "");
    return `<text x="${x}" y="${y}" font-size="${size}" fill="${color}" ${extra}>${esc(s)}</text>`;
  };
  const r = (x, y, w, h, fill, extra = "") =>
    `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${Math.min(4, w / 5)}" fill="${fill}" ${extra}/>`;
  const a = (s, i = 0, cl = "pop") =>
    `<g class="${cl}" style="--d:${(i * 0.025).toFixed(3)}s">${s}</g>`;
  const label = (s) => t(32, 45, s, 23, muted);
  const icon = (name, x, y, size) => {
    const key = name.replace(/[^a-z0-9]/gi, "").toLowerCase();
    const found = iconBySlug.get(iconAliases[key] ?? key);
    if (key === "email") {
      return `<path d="M3 5h18v14H3z M3 6l9 7 9-7" transform="translate(${x} ${y}) scale(${size / 24})" fill="none" stroke="${sq[3]}" stroke-width="1.7"/>`;
    }
    if (key === "linkedin" && !found) {
      return `<path d="M3 3h18v18H3z M7 10v7 M7 7v1 M11 17v-7 M11 12c1-3 6-3 6 1v4" transform="translate(${x} ${y}) scale(${size / 24})" fill="none" stroke="${sq[3]}" stroke-width="1.5"/>`;
    }
    return found
      ? `<path d="${found.path}" transform="translate(${x} ${y}) scale(${size / 24})" fill="${sq[3]}"/>`
      : `<path d="M${x + size * 0.2} ${y + size * 0.2}l-${size * 0.15} ${size * 0.3} ${size * 0.15} ${size * 0.3} M${x + size * 0.8} ${y + size * 0.2}l${size * 0.15} ${size * 0.3} -${size * 0.15} ${size * 0.3} M${x + size * 0.6} ${y + size * 0.1}l-${size * 0.2} ${size * 0.8}" stroke="${sq[3]}" stroke-width="3" fill="none"/>`;
  };
  async function save(id, w, h, body, alt, link = "", isSample = false) {
    if (isSample) {
      body += t(w - 24, 28, "Sample data", 14, muted, 'text-anchor="end"');
      alt += " (sample data)";
    }
    const font = await cardFont(used);
    used = "";
    link = safeLink(link);
    const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}" viewBox="0 0 ${w} ${h}" role="img"><title>${esc(alt)}</title><style>
${font}
text{font-family:JB,monospace}
.pop,.drop,.flip,.branch,.sweep,.noise,.highlight{
  transform-box:fill-box;transform-origin:center;
  animation:pop 12s infinite both;animation-delay:var(--d,0s)
}
.drop{animation-name:drop}.flip{animation-name:flip}.branch{animation-name:branch;transform-origin:top}
.sweep{animation-name:sweep}.noise{animation-name:noise}.highlight{animation-name:highlight}
@keyframes pop{0%,4%,98%,100%{opacity:0;transform:scale(.18)}13%,87%{opacity:1;transform:scale(1)}}
@keyframes drop{0%,4%,98%,100%{opacity:0;transform:translateY(-24px)}14%,87%{opacity:1;transform:translateY(0)}}
@keyframes flip{0%,4%,98%,100%{opacity:0;transform:scaleX(.05)}14%,87%{opacity:1;transform:scaleX(1)}}
@keyframes branch{0%,4%,98%,100%{opacity:0;transform:scaleY(0)}16%,87%{opacity:1;transform:scaleY(1)}}
@keyframes sweep{0%,4%,98%,100%{opacity:0}12%,87%{opacity:1}}
@keyframes noise{0%,5%,100%{opacity:1}22%,87%{opacity:0}}
@keyframes highlight{0%,15%,38%,100%{opacity:0}24%{opacity:.72}}
.highlight,.noise{opacity:0}
@media(prefers-reduced-motion:reduce){
  .pop,.drop,.flip,.branch,.sweep,.noise,.highlight{animation:none!important}
}
</style>${r(1, 1, w - 2, h - 2, bg, `stroke="${border}" stroke-width="2"`)}${body}</svg>`;
    await fs.writeFile(`profile/cards/${id}-${mode}.svg`, svg);
    if (mode === "light") cards.push({ id, w, alt, link });
  }
  let b = "";
  const palette = [
    sq[1],
    sq[2],
    sq[3],
    sq[4],
    mode === "dark" ? "#FF7979" : "#9A0B10",
    mode === "dark" ? "#FF9B97" : "#71080C",
    mode === "dark" ? "#FFC1BC" : "#490608",
  ];
  if (mode === "light") {
    palette[3] = "#C10E15";
    palette[4] = "#9A0B10";
  }
  for (let y = 0; y < 40; y++)
    for (let x = 0; x < 40; x++) {
      const pixel = photo?.[y * 40 + x];
      const tone = pixel
        ? Math.round(Math.max(0, Math.min(1, (pixel.luma - 0.13) / 0.72)) * 6)
        : 0;
      const shade = mode === "dark" ? tone : 6 - tone;
      const left = 40 + x * 8.5,
        top = 40 + y * 8.5;
      b += r(left, top, 7, 7, sq[0]);
      if (pixel && !pixel.empty)
        b += a(r(left, top, 7, 7, palette[shade]), (x + y) / 2);
    }
  const step = Math.min(20, Math.floor(790 / (name.length * 6)));
  for (let y = 0; y < 7; y++)
    for (let x = 0; x < name.length * 6 - 1; x++) {
      const on = glyph[name[Math.floor(x / 6)]].split("/")[y][x % 6] === "1";
      const left = 425 + x * step,
        top = 98 + y * step;
      const tone = (((x * 113) ^ (y * 199) ^ (x * y * 17)) >>> 0) % 17;
      b += r(left, top, step - 3, step - 3, sq[0]);
      if (tone > 10)
        b += a(
          r(left, top, step - 3, step - 3, sq[1 + (tone % 4)]),
          0,
          "noise",
        );
      if (on) {
        b += a(r(left, top, step - 3, step - 3, sq[3]), x, "sweep");
        b += a(
          r(
            left,
            top,
            step - 3,
            step - 3,
            mode === "dark" ? "#FF9999" : "#FFCCC4",
          ),
          x,
          "highlight",
        );
      }
    }
  b +=
    t(425, 62, "GITHUB / @" + c.username, 22, muted) +
    t(425, 290, c.role, 23) +
    t(425, 330, "// " + c.location, 20, muted);
  if (!photo) b += t(40, 400, "Photo pending", 14, muted);
  await save("header", 1280, 420, b, "Profile header: " + name);
  b = label("git log --graph");
  c.about.forEach((v, i) => {
    let y = 99 + i * 57;
    if (i < c.about.length - 1)
      b += a(r(48, y - 5, 3, 57, sq[2]), i * 12 + 4, "branch");
    b += a(
      r(40, y - 12, 19, 19, sq[3]) +
        t(
          80,
          y + 5,
          createHash("sha256").update(v.message).digest("hex").slice(0, 7),
          21,
          sq[3],
        ) +
        t(205, y + 5, v.message, 22) +
        t(1245, y + 5, v.date, 17, muted, 'text-anchor="end"') +
        (i === 0 ? t(205, y + 27, "(HEAD -> main)", 14, muted) : ""),
      i * 12,
    );
  });
  await save("about", 1280, 110 + c.about.length * 57, b, "About: git log");
  b = label("Tech stack");
  c.stack.slice(0, 16).forEach((s, i) => {
    let x = 32 + (i % 8) * 153,
      y = 70 + Math.floor(i / 8) * 140;
    b += a(
      r(x, y, 126, 126, sq[0]) +
        icon(s, x + 42, y + 18, 42) +
        t(x + 63, y + 100, s, 15, fg, 'text-anchor="middle"'),
      i * 4,
      "flip",
    );
  });
  await save(
    "stack",
    1280,
    85 + Math.ceil(Math.min(16, c.stack.length) / 8) * 140,
    b,
    "Technology stack",
  );
  b = label("GitHub activity");
  const vals = [
    ["Commits", data.commits],
    ["PRs", data.prs],
    ["Issues", data.issues],
    ["Stars", data.stars],
    ["Repos", data.repos],
  ];
  let max = Math.max(1, ...vals.map((v) => Math.log1p(v[1])));
  vals.forEach(([s, n], i) => {
    let x = 70 + i * 122,
      k = n ? Math.max(1, Math.round((Math.log1p(n) / max) * 8)) : 0;
    for (let j = 0; j < 8; j++) b += r(x - 10, 270 - j * 24, 20, 20, sq[0]);
    for (let j = 0; j < k; j++)
      b += a(
        r(x - 10, 270 - j * 24, 20, 20, sq[2 + (j % 3)]),
        j * 3 + i,
        "drop",
      );
    b +=
      a(
        t(
          x,
          285 - Math.max(1, k) * 24,
          String(n),
          23,
          fg,
          'text-anchor="middle"',
        ),
        k * 3 + i,
        "drop",
      ) + t(x, 325, s, 16, muted, 'text-anchor="middle"');
  });
  await save("stats", 630, 360, b, "GitHub activity statistics", "", sample);
  b = label("Languages");
  let ls = Object.entries(data.languages).sort((a, b) => b[1].size - a[1].size);
  if (ls.length > 7)
    ls = [
      ...ls.slice(0, 6),
      [
        "Other",
        { size: ls.slice(6).reduce((s, v) => s + v[1].size, 0), color: muted },
      ],
    ];
  let total = ls.reduce((s, v) => s + v[1].size, 0);
  let alloc = ls.map(([n, v]) => ({
    n,
    color: v.color || muted,
    raw: total ? (v.size / total) * 100 : 0,
  }));
  let left = 100 - alloc.reduce((s, v) => s + Math.floor(v.raw), 0);
  let ranked = [...alloc].sort((a, b) => (b.raw % 1) - (a.raw % 1));
  alloc.forEach((v) => (v.count = Math.floor(v.raw)));
  if (total) for (let i = 0; i < left; i++) ranked[i].count++;
  let colors = alloc.flatMap((v) => Array(v.count).fill(v.color));
  for (let i = 0; i < 100; i++)
    b += a(
      r(
        32 + (i % 10) * 25,
        76 + Math.floor(i / 10) * 25,
        21,
        21,
        colors[i] || sq[0],
      ),
      i * 0.55,
    );
  if (!total) b += t(306, 92, "No language data", 17, muted);
  alloc.forEach((v, i) => {
    let y = 92 + i * 34;
    b +=
      r(306, y - 13, 14, 14, v.color) +
      t(330, y, v.n, 17) +
      t(602, y, v.count + "%", 17, muted, 'text-anchor="end"');
  });
  await save(
    "languages",
    630,
    360,
    b,
    "Repository language distribution",
    "",
    sample,
  );
  b = label("Contribution streak");
  let days = data.weeks.flatMap((w) => w.contributionDays),
    best = [],
    run = [];
  for (const d of days) {
    if (d.contributionCount) {
      run.push(d);
      if (run.length > best.length) best = [...run];
    } else run = [];
  }
  let current = run;
  if (!current.length && days.at(-1)?.contributionCount === 0) {
    let j = days.length - 2;
    while (j >= 0 && days[j].contributionCount) j--;
    current = days.slice(j + 1, -1);
  }
  const bs = new Set(best.map((d) => d.date));
  data.weeks.forEach((w, i) =>
    w.contributionDays.forEach((d, j) => {
      let x = 32 + i * 15,
        y =
          105 + (d.weekday ?? new Date(d.date + "T00:00:00Z").getUTCDay()) * 19;
      let k = d.contributionCount
        ? Math.min(4, 1 + Math.floor(Math.log2(d.contributionCount)))
        : 0;
      b += r(x, y, 12, 12, sq[k]);
      if (bs.has(d.date))
        b += a(
          r(x, y, 12, 12, mode === "dark" ? "#FF8D8F" : "#70080D"),
          best.findIndex((v) => v.date === d.date) *
            Math.min(2, 68 / best.length),
        );
    }),
  );
  b +=
    t(32, 260, days[0]?.date || "", 16, muted) +
    t(825, 260, days.at(-1)?.date || "", 16, muted, 'text-anchor="end"');
  [
    [data.total, "Total contributions", days],
    [current.length, "Current streak", current],
    [best.length, "Longest streak", best],
  ].forEach(([n, s, ds], i) => {
    let y = 83 + i * 70;
    b +=
      t(870, y, String(n), 28, sq[3]) +
      t(960, y, s, 18) +
      t(
        870,
        y + 24,
        ds.length ? `${ds[0].date} - ${ds.at(-1).date}` : "No streak",
        14,
        muted,
      );
  });
  await save(
    "streak",
    1280,
    300,
    b,
    "Contribution calendar and streaks",
    "",
    sample,
  );
  await save(
    "projects",
    1280,
    85,
    a(label("Selected projects")),
    "Selected projects",
  );
  for (const [i, v] of c.projects.slice(0, 4).entries()) {
    b =
      r(30, 28, 22, 22, sq[3]) +
      t(65, 49, v.name, 27) +
      t(30, 94, v.description, 17, muted) +
      r(30, 125, 14, 14, languageColors[v.language] || sq[2]) +
      t(53, 138, v.language || "Not configured", 16);
    let x = 30;
    for (const tag of v.tags.slice(0, 3)) {
      const w = tag.length * 11 + 24;
      b += a(r(x, 165, w, 30, sq[0]) + t(x + 12, 185, tag, 15), i * 4);
      x += w + 8;
    }
    await save("project-" + i, 630, 220, a(b, i * 5), v.name, v.link);
  }
  for (const [i, [s, url]] of Object.entries(c.links).entries()) {
    b =
      icon(s, 25, 24, 34) +
      t(78, 48, s, 23) +
      t(278, 48, url ? "↗" : "—", 21, muted, 'text-anchor="end"');
    await save(
      "link-" + i,
      305,
      82,
      a(b, i * 5),
      url ? s : s + " (link pending)",
      url,
    );
  }
  b = t(32, 43, "$ git push origin main", 22);
  for (let i = 0; i < 48; i++)
    b +=
      r(32 + i * 25, 67, 21, 21, sq[0]) +
      a(r(32 + i * 25, 67, 21, 21, sq[3]), i);
  b += a(t(32, 122, "Everything up-to-date", 20, muted), 54);
  await save("footer", 1280, 150, b, "Git push footer");
}
const picture = (v) => {
  const w = v.w === 1280 ? "100%" : v.w === 630 ? "49%" : "23%";
  const p = `<picture><source media="(prefers-color-scheme: dark)" srcset="profile/cards/${v.id}-dark.svg"><img src="profile/cards/${v.id}-light.svg" width="${w}" alt="${esc(v.alt)}"></picture>`;
  return v.link ? `<a href="${esc(v.link)}">${p}</a>` : p;
};
let rows = [],
  row = [];
for (const v of cards) {
  if (v.w === 1280) {
    if (row.length) rows.push(row);
    rows.push([v]);
    row = [];
  } else {
    row.push(v);
    if (row.length === (v.w === 630 ? 2 : 4)) {
      rows.push(row);
      row = [];
    }
  }
}
if (row.length) rows.push(row);
await fs.writeFile(
  "README.md",
  rows
    .map((r) => `<p align="center">${r.map(picture).join("\n")}</p>`)
    .join("\n\n") + "\n",
);
let html = `<!doctype html><html><meta charset="utf-8"><meta name="viewport" content="width=device-width"><title>Profile preview</title><style>body{margin:0;font:14px system-ui;background:#ddd}section{padding:24px}article{max-width:896px;margin:auto}p{display:flex;justify-content:center;gap:1%;margin:8px 0}p img{display:block;width:100%}p a,p span{display:block}h2{max-width:896px;margin:auto auto 16px}.dark{background:#0d1117;color:white}.light{background:white;color:#24292f}</style>`;
for (const mode of ["light", "dark"])
  html += `<section class="${mode}"><h2>${mode} / GitHub README preview</h2><article>${rows
    .map(
      (row) =>
        `<p>${row
          .map((v) => {
            let tag = v.link ? "a" : "span";
            return `<${tag} ${v.link ? `href="${esc(v.link)}"` : ""} style="width:${v.w === 1280 ? 100 : v.w === 630 ? 49 : 23}%"><img alt="${esc(v.alt)}" src="profile/cards/${v.id}-${mode}.svg"></${tag}>`;
          })
          .join("")}</p>`,
    )
    .join("")}</article></section>`;
html += "</html>\n";
await fs.writeFile("preview.html", html);
if (process.env.PROFILE_STANDALONE_PREVIEW) {
  const standalone = await Promise.all(
    [...html.matchAll(/src="(profile\/cards\/[^"]+\.svg)"/g)].map(
      async ([tag, file]) => [
        tag,
        `src="data:image/svg+xml;base64,${(await fs.readFile(file)).toString("base64")}"`,
      ],
    ),
  );
  for (const [tag, embedded] of standalone) html = html.replace(tag, embedded);
  await fs.writeFile(process.env.PROFILE_STANDALONE_PREVIEW, html);
}
console.log(`Rendered ${cards.length * 2} SVGs`);
