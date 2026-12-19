#!/usr/bin/env node
/**
 * Generates clearly labelled DEMO MP4 training videos and WebVTT subtitles
 * inside private storage/videos and storage/subtitles (never public/).
 */
import { execFileSync, spawnSync } from "node:child_process";
import fs from "node:fs";
import path from "node:path";

const rootDir = process.cwd();
const videosDir = path.join(rootDir, "storage", "videos");
const subtitlesDir = path.join(rootDir, "storage", "subtitles");

fs.mkdirSync(videosDir, { recursive: true });
fs.mkdirSync(subtitlesDir, { recursive: true });

function hasDrawtext() {
  const res = spawnSync("ffmpeg", ["-hide_banner", "-filters"], { encoding: "utf8" });
  return (res.stdout || "").includes(" drawtext ");
}

const drawtextSupported = hasDrawtext();

const demoLessons = [
  {
    id: "demo-eps-01",
    title: "LESSON 1.1  WHAT IS EXPANDED POLYSTYRENE (EPS)",
    subtitle: "DEMO PLACEHOLDER VIDEO - REPLACE WITH EPACK APPROVED VIDEO",
    duration: 20,
    accentHex: "0x246BFD",
    vtt: `WEBVTT

00:00:00.500 --> 00:00:05.000
[DEMO VIDEO] Welcome to EPACK EPS Academy, Level 01: What is Expanded Polystyrene?

00:00:05.200 --> 00:00:10.500
Expanded Polystyrene, or EPS, is a lightweight rigid closed-cell foam produced from polystyrene beads.

00:00:10.700 --> 00:00:15.500
Because most of its volume consists of trapped air inside closed polymer cells, EPS provides strong thermal insulation and shock absorption.

00:00:15.700 --> 00:00:19.800
Note: This is a clearly labelled demo placeholder video. Administrators can replace it with EPACK-approved training footage at any time.
`,
  },
  {
    id: "demo-eps-02",
    title: "LESSON 1.2  RAW RESIN BEADS & CELLULAR STRUCTURE",
    subtitle: "DEMO PLACEHOLDER VIDEO - REPLACE WITH EPACK APPROVED VIDEO",
    duration: 20,
    accentHex: "0x41D9FF",
    vtt: `WEBVTT

00:00:00.500 --> 00:00:05.000
[DEMO VIDEO] In Lesson 1.2, we explore the transformation from raw expandable polystyrene beads to cellular foam.

00:00:05.200 --> 00:00:10.500
Unexpanded raw beads are small, dense polymer spheres containing a blowing agent that enables expansion when heated under controlled conditions.

00:00:10.700 --> 00:00:15.500
Once pre-expanded and matured, the beads form a lightweight closed-cell matrix that can be fused into protective packaging or insulation blocks.

00:00:15.700 --> 00:00:19.800
Specific process parameters and raw material grades will be loaded from approved EPACK Standard Operating Procedures.
`,
  },
  {
    id: "demo-eps-03",
    title: "LESSON 1.3  INDUSTRIAL PROCESS OVERVIEW & APPLICATIONS",
    subtitle: "DEMO PLACEHOLDER VIDEO - REPLACE WITH EPACK APPROVED VIDEO",
    duration: 20,
    accentHex: "0x25C481",
    vtt: `WEBVTT

00:00:00.500 --> 00:00:05.000
[DEMO VIDEO] Lesson 1.3 introduces a high-level educational overview of how EPS is processed and applied across industries.

00:00:05.200 --> 00:00:10.500
Typical educational stages include raw bead reception, pre-expansion, stabilization, moulding, quality inspection, and dispatch.

00:00:10.700 --> 00:00:15.500
Finished EPS products serve protective appliance packaging, cold-chain insulation, and building thermal panels.

00:00:15.700 --> 00:00:19.800
Complete the sequence activity and Level 01 assessment to unlock Level 02 and earn your Demo Completion Certificate.
`,
  },
];

for (const item of demoLessons) {
  const mp4Path = path.join(videosDir, `${item.id}.mp4`);
  const vttPath = path.join(subtitlesDir, `${item.id}.vtt`);

  fs.writeFileSync(vttPath, item.vtt, "utf8");

  if (fs.existsSync(mp4Path) && fs.statSync(mp4Path).size > 10000) {
    console.log(`[skip] ${mp4Path} already exists`);
    continue;
  }

  const baseFilter = [
    `drawgrid=width=64:height=64:thickness=1:color=0x1A2940@0.55`,
    `drawbox=x=48:y=48:w=1184:h=624:color=${item.accentHex}@0.35:t=2`,
    `drawbox=x=72:y=590:w=1136:h=10:color=0x141F30@0.9:t=fill`,
    `drawbox=x=72:y=590:w='min(1136,1136*t/${item.duration})':h=10:color=${item.accentHex}@0.95:t=fill`,
  ];

  if (drawtextSupported) {
    const safeTitle = item.title.replace(/:/g, "\\:").replace(/'/g, "\\'");
    const safeSub = item.subtitle.replace(/:/g, "\\:").replace(/'/g, "\\'");
    baseFilter.push(
      `drawtext=text='EPACK EPS ACADEMY':fontcolor=0x41D9FF:fontsize=26:x=84:y=92`,
      `drawtext=text='${safeTitle}':fontcolor=0xF5F7FA:fontsize=34:x=84:y=295`,
      `drawtext=text='${safeSub}':fontcolor=0xFFB547:fontsize=20:x=84:y=356`,
      `drawtext=text='CLOSED-CELL MATERIAL TRAINING MODULE  |  DEMO STREAM':fontcolor=0xAAB6C6:fontsize=18:x=84:y=548`
    );
  }

  const args = [
    "-y",
    "-f",
    "lavfi",
    "-i",
    `color=c=0x070B12:s=1280x720:r=24:d=${item.duration}`,
    "-f",
    "lavfi",
    "-i",
    `sine=frequency=220:sample_rate=44100:duration=${item.duration}`,
    "-vf",
    baseFilter.join(","),
    "-af",
    "volume=0.04,afade=t=in:st=0:d=1,afade=t=out:st=18:d=2",
    "-c:v",
    "libx264",
    "-pix_fmt",
    "yuv420p",
    "-preset",
    "veryfast",
    "-crf",
    "28",
    "-c:a",
    "aac",
    "-b:a",
    "64k",
    "-movflags",
    "+faststart",
    mp4Path,
  ];

  console.log(`[ffmpeg] Generating ${mp4Path}...`);
  execFileSync("ffmpeg", args, { stdio: "pipe" });
  console.log(`[done] ${mp4Path} (${fs.statSync(mp4Path).size} bytes)`);
}

console.log("Demo videos and VTT subtitles generated cleanly.");
