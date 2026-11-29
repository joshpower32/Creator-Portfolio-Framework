#!/usr/bin/env node
// Looks up each video in app.js on Pexels and writes video-data.js (public links only).
// Run from the project root with the key in the PEXELS_KEY environment variable.
import { readFileSync, writeFileSync } from "fs";

const key = process.env.PEXELS_KEY;
if (!key) {
  console.error("Missing PEXELS_KEY environment variable.");
  process.exit(1);
}

const root = new URL("../", import.meta.url);
const app = readFileSync(new URL("app.js", root), "utf8");
const block = app.match(/const VIDEO_IDS = \[([\s\S]*?)\];/);
if (!block) throw new Error("VIDEO_IDS not found in app.js");
const ids = block[1].replace(/\/\/.*$/gm, "").match(/\d+/g);

const data = {};
for (const id of ids) {
  const res = await fetch(`https://api.pexels.com/videos/videos/${id}`, { headers: { Authorization: key } });
  if (!res.ok) {
    console.error(`Video ${id} failed (HTTP ${res.status}). Nothing was written.`);
    process.exit(1);
  }
  const v = await res.json();
  const mp4 = v.video_files.filter(f => f.file_type === "video/mp4");
  const portrait = mp4.filter(f => f.height >= f.width);
  const best = (portrait.length ? portrait : mp4).sort((a, b) => b.width * b.height - a.width * a.height)[0];
  if (!best) {
    console.error(`Video ${id} has no MP4. Nothing was written.`);
    process.exit(1);
  }
  const { link, file_type, width, height } = best;
  data[id] = { image: v.image, video_files: [{ link, file_type, width, height }] };
  console.log(`OK ${id}`);
}

writeFileSync(new URL("video-data.js", root), `window.VIDEO_DATA = ${JSON.stringify(data, null, 2)};\n`);
console.log(`Wrote video-data.js with ${ids.length} videos.`);
