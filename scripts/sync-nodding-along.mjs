#!/usr/bin/env node
/**
 * Regenerates src/data/nodding-along-episodes.json from https://noddingalong.tech/llms.txt.
 *
 * The site has no RSS or JSON feed; llms.txt lists every episode as
 *   - [Title](https://noddingalong.tech/videos/<slug>.md) (premieres Tue 8 Dec, 16:00 CET): Summary
 * Dates carry no year, so the year is inferred: months before the first listed
 * month roll into the next year. Run with `npm run sync:nodding-along`.
 */
import { writeFile } from 'node:fs/promises';

const SOURCE = 'https://noddingalong.tech/llms.txt';
const OUT = new URL('../src/data/nodding-along-episodes.json', import.meta.url);
const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
const LINE =
  /^- \[(?<title>[^\]]+)\]\(https:\/\/noddingalong\.tech\/videos\/(?<slug>[a-z0-9-]+)\.md\)(?: \((?:premieres|premiered) \w{3} (?<day>\d{1,2}) (?<month>\w{3}), (?<time>\d{2}:\d{2}) CET\))?: (?<summary>.+)$/;

const startYear = Number(process.argv[2] ?? new Date().getUTCFullYear());

const res = await fetch(SOURCE);
if (!res.ok) throw new Error(`${SOURCE} → ${res.status}`);
const text = await res.text();
const section = text.split('## Episodes')[1]?.split('\n## ')[0];
if (!section) throw new Error('No "## Episodes" section in llms.txt');

let year = startYear;
let prevMonth = -1;
const episodes = [];
for (const line of section.split('\n')) {
  const m = LINE.exec(line.trim());
  if (!m?.groups) continue;
  const { title, slug, day, month, time, summary } = m.groups;
  let premiere = null;
  if (month) {
    const mi = MONTHS.indexOf(month);
    if (mi < 0) throw new Error(`Unknown month "${month}" in: ${line}`);
    if (prevMonth >= 0 && mi < prevMonth) year += 1;
    prevMonth = mi;
    // CET is UTC+1 (all premieres fall in winter time).
    const [h, min] = time.split(':').map(Number);
    premiere = new Date(Date.UTC(year, mi, Number(day), h - 1, min)).toISOString();
  }
  episodes.push({ title, slug, url: `https://noddingalong.tech/videos/${slug}`, premiere, summary });
}

if (!episodes.length) throw new Error('Parsed 0 episodes; the llms.txt format may have changed');
await writeFile(OUT, `${JSON.stringify(episodes, null, 2)}\n`);
console.log(`Wrote ${episodes.length} episodes to ${OUT.pathname}`);
