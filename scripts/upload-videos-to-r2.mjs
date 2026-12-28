#!/usr/bin/env node
/**
 * Uploads all 14 EPACK EPS training videos (EP01–EP14) to a private Cloudflare R2 bucket.
 *
 * Uses zero external npm dependencies (pure Node built-in `node:crypto`, `node:fs`, `node:https`).
 * Reads configuration from environment variables or `.env.local` in the project root:
 *   R2_ACCOUNT_ID=...            (or R2_ENDPOINT=https://<account>.r2.cloudflarestorage.com)
 *   R2_BUCKET_NAME=...
 *   R2_ACCESS_KEY_ID=...
 *   R2_SECRET_ACCESS_KEY=...
 *
 * Usage:
 *   npm run upload:r2            # skips files already uploaded with matching byte size
 *   npm run upload:r2 -- --dry-run
 *   npm run upload:r2 -- --force
 */

import crypto from "node:crypto";
import fs from "node:fs";
import http from "node:http";
import https from "node:https";
import path from "node:path";

const args = new Set(process.argv.slice(2));
const DRY_RUN = args.has("--dry-run");
const FORCE = args.has("--force");

function loadDotEnvLocal() {
  const envPath = path.join(process.cwd(), ".env.local");
  if (!fs.existsSync(envPath)) return;
  const content = fs.readFileSync(envPath, "utf8");
  for (const rawLine of content.split(/\r?\n/)) {
    const line = rawLine.trim();
    if (!line || line.startsWith("#")) continue;
    const eq = line.indexOf("=");
    if (eq <= 0) continue;
    const key = line.slice(0, eq).trim();
    let val = line.slice(eq + 1).trim();
    if (
      (val.startsWith('"') && val.endsWith('"')) ||
      (val.startsWith("'") && val.endsWith("'"))
    ) {
      val = val.slice(1, -1);
    }
    if (!process.env[key]) {
      process.env[key] = val;
    }
  }
}

function encodeRfc3986(value) {
  return encodeURIComponent(value).replace(
    /[!'()*]/g,
    (ch) => `%${ch.charCodeAt(0).toString(16).toUpperCase()}`
  );
}

function hmacSha256(key, data) {
  return crypto.createHmac("sha256", key).update(data, "utf8").digest();
}

function sha256Hex(data) {
  return crypto.createHash("sha256").update(data, "utf8").digest("hex");
}

function toAmzDate(date = new Date()) {
  const iso = date.toISOString().replace(/[:-]|\.\d{3}/g, "");
  return { amzDate: iso, dateStamp: iso.slice(0, 8) };
}

function signUrl(cfg, method, key, expiresSeconds = 3600) {
  const endpointUrl = new URL(cfg.endpoint);
  const host = endpointUrl.host;
  const cleanKey = key.replace(/^\/+/, "");
  const basePath = endpointUrl.pathname.replace(/\/+$/, "");
  const canonicalUri = `${basePath}/${encodeRfc3986(cfg.bucketName)}/${cleanKey
    .split("/")
    .map(encodeRfc3986)
    .join("/")}`;

  const { amzDate, dateStamp } = toAmzDate();
  const credentialScope = `${dateStamp}/${cfg.region}/s3/aws4_request`;

  const queryParams = [
    ["X-Amz-Algorithm", "AWS4-HMAC-SHA256"],
    ["X-Amz-Credential", `${cfg.accessKeyId}/${credentialScope}`],
    ["X-Amz-Date", amzDate],
    ["X-Amz-Expires", String(expiresSeconds)],
    ["X-Amz-SignedHeaders", "host"],
  ];

  const canonicalQueryString = queryParams
    .map(([k, v]) => [encodeRfc3986(k), encodeRfc3986(v)])
    .sort(([ak, av], [bk, bv]) => (ak < bk ? -1 : ak > bk ? 1 : av < bv ? -1 : av > bv ? 1 : 0))
    .map(([k, v]) => `${k}=${v}`)
    .join("&");

  const canonicalRequest = [
    method,
    canonicalUri,
    canonicalQueryString,
    `host:${host}\n`,
    "host",
    "UNSIGNED-PAYLOAD",
  ].join("\n");

  const stringToSign = [
    "AWS4-HMAC-SHA256",
    amzDate,
    credentialScope,
    sha256Hex(canonicalRequest),
  ].join("\n");

  const kDate = hmacSha256(`AWS4${cfg.secretAccessKey}`, dateStamp);
  const kRegion = hmacSha256(kDate, cfg.region);
  const kService = hmacSha256(kRegion, "s3");
  const kSigning = hmacSha256(kService, "aws4_request");
  const signature = crypto
    .createHmac("sha256", kSigning)
    .update(stringToSign, "utf8")
    .digest("hex");

  return `${endpointUrl.protocol}//${host}${canonicalUri}?${canonicalQueryString}&X-Amz-Signature=${signature}`;
}

function getTransport(url) {
  return url.protocol === "http:" ? http : https;
}

function headObject(cfg, key) {
  const signedUrl = new URL(signUrl(cfg, "HEAD", key, 300));
  return new Promise((resolve) => {
    const req = getTransport(signedUrl).request(signedUrl, { method: "HEAD" }, (res) => {
      res.resume();
      const len = res.headers["content-length"]
        ? parseInt(res.headers["content-length"], 10)
        : null;
      resolve({ status: res.statusCode || 0, contentLength: len });
    });
    req.on("error", () => resolve({ status: 0, contentLength: null }));
    req.end();
  });
}

function putFile(cfg, key, absPath, sizeBytes) {
  const signedUrl = new URL(signUrl(cfg, "PUT", key, 3600));
  return new Promise((resolve, reject) => {
    const req = getTransport(signedUrl).request(
      signedUrl,
      {
        method: "PUT",
        headers: {
          "Content-Type": "video/mp4",
          "Content-Length": String(sizeBytes),
          "Cache-Control": "private, max-age=3600",
        },
      },
      (res) => {
        let body = "";
        res.setEncoding("utf8");
        res.on("data", (chunk) => {
          body += chunk;
        });
        res.on("end", () => {
          if (res.statusCode && res.statusCode >= 200 && res.statusCode < 300) {
            resolve();
          } else {
            reject(new Error(`HTTP ${res.statusCode}: ${body.slice(0, 300)}`));
          }
        });
      }
    );
    req.on("error", reject);
    const stream = fs.createReadStream(absPath);
    stream.on("error", reject);
    stream.pipe(req);
  });
}

function verifyRange206(cfg, key) {
  const signedUrl = new URL(signUrl(cfg, "GET", key, 300));
  return new Promise((resolve, reject) => {
    const req = getTransport(signedUrl).request(
      signedUrl,
      {
        method: "GET",
        headers: { Range: "bytes=0-63" },
      },
      (res) => {
        res.resume();
        if (res.statusCode === 206) {
          resolve(res.headers["content-range"] || "");
        } else {
          reject(new Error(`Expected HTTP 206 Range check, got ${res.statusCode}`));
        }
      }
    );
    req.on("error", reject);
    req.end();
  });
}

function findLocalVideos() {
  const candidates = [];
  const seriesDir = path.join(process.cwd(), "storage", "videos", "series");
  if (fs.existsSync(seriesDir)) {
    for (const name of fs.readdirSync(seriesDir).sort()) {
      if (name.toLowerCase().endsWith(".mp4")) {
        candidates.push({
          name,
          absPath: path.join(seriesDir, name),
          key: `videos/series/${name}`,
        });
      }
    }
  }

  if (candidates.length === 0) {
    const fallbackDirs = [
      path.join(process.cwd(), "Video", "Fixed_Part1_EP01-07", "EPACK_EPS_Series_Fixed"),
      path.join(process.cwd(), "Video", "Fixed_Part2_EP08-14", "EPACK_EPS_Series_Fixed"),
    ];
    for (const dir of fallbackDirs) {
      if (!fs.existsSync(dir)) continue;
      for (const name of fs.readdirSync(dir).sort()) {
        if (name.toLowerCase().endsWith(".mp4")) {
          candidates.push({
            name,
            absPath: path.join(dir, name),
            key: `videos/series/${name}`,
          });
        }
      }
    }
  }

  return candidates;
}

async function main() {
  loadDotEnvLocal();

  const files = findLocalVideos();
  if (files.length === 0) {
    console.error("No MP4 files found in storage/videos/series/ or Video/.");
    process.exit(1);
  }

  const accountId = (process.env.R2_ACCOUNT_ID || "").trim();
  const explicitEndpoint = (process.env.R2_ENDPOINT || "").trim();
  const bucketName = (process.env.R2_BUCKET_NAME || "").trim();
  const accessKeyId = (process.env.R2_ACCESS_KEY_ID || "").trim();
  const secretAccessKey = (process.env.R2_SECRET_ACCESS_KEY || "").trim();
  const endpoint = (
    explicitEndpoint || (accountId ? `https://${accountId}.r2.cloudflarestorage.com` : "")
  ).replace(/\/+$/, "");

  if (DRY_RUN) {
    console.log(`\n[DRY RUN] Found ${files.length} video files for R2 upload:`);
    let total = 0;
    for (const f of files) {
      const sz = fs.statSync(f.absPath).size;
      total += sz;
      console.log(`  ${f.key} (${(sz / 1048576).toFixed(1)} MB)`);
    }
    console.log(`Total: ${(total / 1048576).toFixed(1)} MB`);
    return;
  }

  if (!endpoint || !bucketName || !accessKeyId || !secretAccessKey) {
    console.error(
      "Missing Cloudflare R2 credentials. Set R2_ACCOUNT_ID (or R2_ENDPOINT), R2_BUCKET_NAME, R2_ACCESS_KEY_ID, and R2_SECRET_ACCESS_KEY in .env.local or your shell."
    );
    process.exit(1);
  }

  const cfg = {
    endpoint,
    bucketName,
    accessKeyId,
    secretAccessKey,
    region: (process.env.R2_REGION || "").trim() || "auto",
  };

  console.log(`\n=== Uploading ${files.length} videos to private R2 bucket "${bucketName}" ===\n`);

  let uploaded = 0;
  let skipped = 0;

  for (let i = 0; i < files.length; i++) {
    const f = files[i];
    const sz = fs.statSync(f.absPath).size;
    const label = `[${i + 1}/${files.length}] ${f.name} (${(sz / 1048576).toFixed(1)} MB)`;

    if (!FORCE) {
      const existing = await headObject(cfg, f.key);
      if (existing.status === 200 && existing.contentLength === sz) {
        console.log(`${label} -> SKIP (already in R2)`);
        skipped++;
        continue;
      }
    }

    process.stdout.write(`${label} -> UPLOADING... `);
    let lastErr = null;
    for (let attempt = 1; attempt <= 2; attempt++) {
      try {
        await putFile(cfg, f.key, f.absPath, sz);
        lastErr = null;
        break;
      } catch (err) {
        lastErr = err;
        if (attempt < 2) {
          process.stdout.write("(retrying) ");
        }
      }
    }

    if (lastErr) {
      console.log("FAILED");
      throw lastErr;
    }

    console.log("OK");
    uploaded++;
  }

  console.log(`\nVerifying HTTP 206 byte-range playback on ${files[0].key}...`);
  const rangeHdr = await verifyRange206(cfg, files[0].key);
  console.log(`[PASS] Range check returned HTTP 206 (${rangeHdr})`);
  console.log(`\nDone! Uploaded: ${uploaded}, Skipped: ${skipped}, Total: ${files.length}\n`);
}

main().catch((err) => {
  console.error("\nR2 upload failed:", err.message || err);
  process.exit(1);
});
