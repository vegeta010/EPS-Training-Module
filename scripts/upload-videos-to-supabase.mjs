#!/usr/bin/env node
/**
 * Upload EPACK EPS Video Series MP4s (EP01-EP14) to a PRIVATE Supabase Storage bucket
 * using Supabase's TUS resumable upload protocol (6 MB chunks, zero external packages).
 *
 * Usage:
 *   node scripts/upload-videos-to-supabase.mjs --dry-run
 *   node scripts/upload-videos-to-supabase.mjs
 *   node scripts/upload-videos-to-supabase.mjs --only EP01,EP02
 *   node scripts/upload-videos-to-supabase.mjs --overwrite
 *   node scripts/upload-videos-to-supabase.mjs --no-create-bucket
 *
 * Required environment variables (in shell or .env.local):
 *   NEXT_PUBLIC_SUPABASE_URL   (or SUPABASE_URL)
 *   SUPABASE_SERVICE_ROLE_KEY  (legacy service_role JWT or sb_secret_... key)
 *
 * Optional:
 *   SUPABASE_STORAGE_BUCKET    (default: training-videos)
 */

import fs from "node:fs";
import path from "node:path";

const ROOT = process.cwd();
const CATALOG_PATH = path.join(ROOT, "src", "lib", "videos", "series-catalog.ts");
const CHUNK_SIZE = 6 * 1024 * 1024; // 6 MB recommended by Supabase for TUS
const FREE_TIER_MAX_BYTES = 50 * 1024 * 1024; // 50 MiB
const DEFAULT_BUCKET = "training-videos";
const MAX_RETRIES = 3;

function loadEnvFile(filename) {
  const fullPath = path.join(ROOT, filename);
  if (!fs.existsSync(fullPath)) return;
  const content = fs.readFileSync(fullPath, "utf8");
  for (const rawLine of content.split(/\r?\n/)) {
    const line = rawLine.trim();
    if (!line || line.startsWith("#")) continue;
    const eqIdx = line.indexOf("=");
    if (eqIdx === -1) continue;
    const key = line.slice(0, eqIdx).trim();
    if (!key || process.env[key] !== undefined) continue;
    let value = line.slice(eqIdx + 1).trim();
    if (
      (value.startsWith('"') && value.endsWith('"')) ||
      (value.startsWith("'") && value.endsWith("'"))
    ) {
      value = value.slice(1, -1);
    }
    process.env[key] = value;
  }
}

function parseArgs(argv) {
  const opts = {
    dryRun: false,
    overwrite: false,
    noCreateBucket: false,
    only: null,
  };
  for (let i = 0; i < argv.length; i++) {
    const arg = argv[i];
    if (arg === "--dry-run") {
      opts.dryRun = true;
    } else if (arg === "--overwrite" || arg === "--force") {
      opts.overwrite = true;
    } else if (arg === "--no-create-bucket") {
      opts.noCreateBucket = true;
    } else if (arg === "--only") {
      const raw = argv[i + 1] || "";
      i++;
      opts.only = new Set(
        raw
          .split(",")
          .map((s) => s.trim().toUpperCase())
          .filter(Boolean)
      );
    } else if (arg.startsWith("--only=")) {
      opts.only = new Set(
        arg
          .slice("--only=".length)
          .split(",")
          .map((s) => s.trim().toUpperCase())
          .filter(Boolean)
      );
    } else if (arg === "--help" || arg === "-h") {
      console.log(
        "Usage: node scripts/upload-videos-to-supabase.mjs [--dry-run] [--overwrite] [--no-create-bucket] [--only EP01,EP02]"
      );
      process.exit(0);
    }
  }
  return opts;
}

function loadSeriesVideos() {
  if (!fs.existsSync(CATALOG_PATH)) {
    throw new Error(`Catalog file not found: ${CATALOG_PATH}`);
  }
  const src = fs.readFileSync(CATALOG_PATH, "utf8");
  const entryRe =
    /code:\s*"([^"]+)"[\s\S]*?filePath:\s*"(storage\/videos\/[^"]+\.mp4)"/g;
  const videos = [];
  let match;
  while ((match = entryRe.exec(src)) !== null) {
    const code = match[1].toUpperCase();
    const storedPath = match[2];
    const objectPath = storedPath.replace(/^storage\/videos\//, "");
    const localPath = path.join(ROOT, storedPath);
    videos.push({ code, storedPath, objectPath, localPath });
  }
  if (videos.length === 0) {
    throw new Error("No video entries parsed from src/lib/videos/series-catalog.ts");
  }
  return videos;
}

function formatMiB(bytes) {
  return `${(bytes / (1024 * 1024)).toFixed(2)} MiB`;
}

function toBase64(value) {
  return Buffer.from(String(value), "utf8").toString("base64");
}

function encodeMetadata(record) {
  return Object.entries(record)
    .map(([k, v]) => `${k} ${toBase64(v)}`)
    .join(",");
}

function encodeStoragePath(objectPath) {
  return objectPath
    .split("/")
    .map((seg) => encodeURIComponent(seg))
    .join("/");
}

function getTusEndpoints(supabaseUrl) {
  const endpoints = [];
  try {
    const parsed = new URL(supabaseUrl);
    if (parsed.hostname.endsWith(".supabase.co") && !parsed.hostname.endsWith(".storage.supabase.co")) {
      const storageHost = parsed.hostname.replace(/\.supabase\.co$/, ".storage.supabase.co");
      endpoints.push(`${parsed.protocol}//${storageHost}/storage/v1/upload/resumable`);
    }
  } catch {
    // ignore malformed URL here; validated earlier
  }
  endpoints.push(`${supabaseUrl}/storage/v1/upload/resumable`);
  return endpoints;
}

async function fetchWithRetry(url, init, label) {
  let lastErr;
  for (let attempt = 1; attempt <= MAX_RETRIES; attempt++) {
    try {
      const res = await fetch(url, init);
      if (res.status >= 500 || res.status === 429) {
        const body = await res.text().catch(() => "");
        lastErr = new Error(`${label}: HTTP ${res.status} ${body}`.trim());
        if (attempt < MAX_RETRIES) {
          await new Promise((r) => setTimeout(r, attempt * 1500));
          continue;
        }
        throw lastErr;
      }
      return res;
    } catch (err) {
      lastErr = err;
      if (attempt < MAX_RETRIES) {
        await new Promise((r) => setTimeout(r, attempt * 1500));
        continue;
      }
    }
  }
  throw lastErr;
}

async function ensurePrivateBucket(supabaseUrl, serviceKey, bucket, noCreate) {
  const authHeaders = {
    apikey: serviceKey,
    Authorization: `Bearer ${serviceKey}`,
  };

  const getRes = await fetch(`${supabaseUrl}/storage/v1/bucket/${encodeURIComponent(bucket)}`, {
    method: "GET",
    headers: authHeaders,
    signal: AbortSignal.timeout(15000),
  });

  if (getRes.ok) {
    const data = await getRes.json();
    if (data.public === true) {
      throw new Error(
        `Security stop: bucket "${bucket}" is PUBLIC. Make it Private in Supabase Dashboard (Storage → Buckets → ${bucket}) before uploading training videos.`
      );
    }
    console.log(`Bucket "${bucket}" verified (private).`);
    return;
  }

  const getText = await getRes.text().catch(() => "");
  if (getRes.status === 401 || getRes.status === 403) {
    throw new Error(
      `Supabase rejected credentials while inspecting bucket "${bucket}" (HTTP ${getRes.status}): ${getText}`
    );
  }

  if (noCreate) {
    throw new Error(
      `Bucket "${bucket}" not found and --no-create-bucket was passed. Create a private bucket named "${bucket}" first.`
    );
  }

  console.log(`Bucket "${bucket}" not found. Creating private bucket...`);
  const createRes = await fetch(`${supabaseUrl}/storage/v1/bucket`, {
    method: "POST",
    headers: {
      ...authHeaders,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      id: bucket,
      name: bucket,
      public: false,
      file_size_limit: FREE_TIER_MAX_BYTES,
      allowed_mime_types: ["video/mp4"],
    }),
    signal: AbortSignal.timeout(15000),
  });

  if (!createRes.ok) {
    const errText = await createRes.text().catch(() => "");
    throw new Error(
      `Failed to create private bucket "${bucket}" (HTTP ${createRes.status}): ${errText}`
    );
  }
  console.log(`Created private bucket "${bucket}".`);
}

async function listExistingSeriesObjects(supabaseUrl, serviceKey, bucket) {
  const existing = new Map();
  const res = await fetch(
    `${supabaseUrl}/storage/v1/object/list/${encodeURIComponent(bucket)}`,
    {
      method: "POST",
      headers: {
        apikey: serviceKey,
        Authorization: `Bearer ${serviceKey}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        prefix: "series",
        limit: 200,
        offset: 0,
      }),
      signal: AbortSignal.timeout(15000),
    }
  );
  if (!res.ok) return existing;
  const rows = await res.json().catch(() => []);
  if (!Array.isArray(rows)) return existing;
  for (const row of rows) {
    if (!row || typeof row.name !== "string") continue;
    const size = Number(row.metadata?.size);
    const fullName = row.name.startsWith("series/") ? row.name : `series/${row.name}`;
    existing.set(fullName, Number.isFinite(size) ? size : null);
  }
  return existing;
}

async function createTusUploadSession(endpoints, serviceKey, bucket, video, fileSize) {
  const metadata = encodeMetadata({
    bucketName: bucket,
    objectName: video.objectPath,
    contentType: "video/mp4",
    cacheControl: "3600",
  });

  let lastErr;
  for (const endpoint of endpoints) {
    try {
      const res = await fetchWithRetry(
        endpoint,
        {
          method: "POST",
          headers: {
            apikey: serviceKey,
            Authorization: `Bearer ${serviceKey}`,
            "Tus-Resumable": "1.0.0",
            "Upload-Length": String(fileSize),
            "Upload-Metadata": metadata,
            "x-upsert": "true",
          },
          signal: AbortSignal.timeout(20000),
        },
        `TUS create (${endpoint})`
      );

      if (!res.ok) {
        const body = await res.text().catch(() => "");
        throw new Error(`HTTP ${res.status} from ${endpoint}: ${body}`);
      }

      const location = res.headers.get("location");
      if (!location) {
        throw new Error(`Missing Location header from ${endpoint}`);
      }

      return new URL(location, endpoint).toString();
    } catch (err) {
      lastErr = err;
    }
  }
  throw lastErr || new Error("Failed to initiate TUS upload session.");
}

async function uploadFileViaTus(endpoints, serviceKey, bucket, video, fileSize) {
  const uploadUrl = await createTusUploadSession(
    endpoints,
    serviceKey,
    bucket,
    video,
    fileSize
  );

  const fd = fs.openSync(video.localPath, "r");
  try {
    let offset = 0;
    const buffer = Buffer.allocUnsafe(CHUNK_SIZE);
    while (offset < fileSize) {
      const bytesToRead = Math.min(CHUNK_SIZE, fileSize - offset);
      const bytesRead = fs.readSync(fd, buffer, 0, bytesToRead, offset);
      if (bytesRead <= 0) break;
      const chunk = buffer.subarray(0, bytesRead);

      const res = await fetchWithRetry(
        uploadUrl,
        {
          method: "PATCH",
          headers: {
            apikey: serviceKey,
            Authorization: `Bearer ${serviceKey}`,
            "Tus-Resumable": "1.0.0",
            "Upload-Offset": String(offset),
            "Content-Type": "application/offset+octet-stream",
          },
          body: chunk,
          signal: AbortSignal.timeout(120000),
        },
        `${video.code} chunk @ ${offset}`
      );

      if (!res.ok) {
        const body = await res.text().catch(() => "");
        throw new Error(
          `PATCH failed for ${video.code} at offset ${offset} (HTTP ${res.status}): ${body}`
        );
      }

      const serverOffsetRaw = res.headers.get("upload-offset");
      const serverOffset = serverOffsetRaw ? Number.parseInt(serverOffsetRaw, 10) : NaN;
      offset = Number.isFinite(serverOffset) ? serverOffset : offset + bytesRead;

      const pct = Math.min(100, Math.round((offset / fileSize) * 100));
      process.stdout.write(
        `\r  [${video.code}] ${pct}% (${formatMiB(offset)} / ${formatMiB(fileSize)})`
      );
    }
    process.stdout.write("\n");
  } finally {
    fs.closeSync(fd);
  }
}

async function verifySignedUrl(supabaseUrl, serviceKey, bucket, objectPath) {
  const res = await fetch(
    `${supabaseUrl}/storage/v1/object/sign/${encodeURIComponent(
      bucket
    )}/${encodeStoragePath(objectPath)}`,
    {
      method: "POST",
      headers: {
        apikey: serviceKey,
        Authorization: `Bearer ${serviceKey}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({ expiresIn: 120 }),
      signal: AbortSignal.timeout(10000),
    }
  );
  if (!res.ok) {
    const body = await res.text().catch(() => "");
    throw new Error(`Signed URL verification failed (HTTP ${res.status}): ${body}`);
  }
  const data = await res.json();
  if (!data?.signedURL && !data?.signedUrl) {
    throw new Error("Signed URL response missing signedURL field.");
  }
}

async function main() {
  loadEnvFile(".env.local");
  loadEnvFile(".env");

  const opts = parseArgs(process.argv.slice(2));
  const supabaseUrl = (
    process.env.SUPABASE_URL ||
    process.env.NEXT_PUBLIC_SUPABASE_URL ||
    ""
  )
    .trim()
    .replace(/\/+$/, "");
  const serviceKey = (process.env.SUPABASE_SERVICE_ROLE_KEY || "").trim();
  const bucket = (process.env.SUPABASE_STORAGE_BUCKET || DEFAULT_BUCKET).trim();

  let videos = loadSeriesVideos();
  if (opts.only && opts.only.size > 0) {
    videos = videos.filter((v) => opts.only.has(v.code));
  }
  if (videos.length === 0) {
    throw new Error("No matching videos selected.");
  }

  let totalBytes = 0;
  let maxBytes = 0;
  let missingLocal = 0;
  const rows = [];

  for (const video of videos) {
    if (!fs.existsSync(video.localPath)) {
      missingLocal++;
      rows.push({ ...video, size: null, exists: false });
      continue;
    }
    const size = fs.statSync(video.localPath).size;
    totalBytes += size;
    if (size > maxBytes) maxBytes = size;
    rows.push({ ...video, size, exists: true });
  }

  console.log(`\nEPACK EPS Video Series → Supabase Storage (${bucket})`);
  console.log(`Target URL: ${supabaseUrl || "(not set — dry run)"}`);
  console.log(`Selected: ${rows.length} video(s) | Total: ${formatMiB(totalBytes)} | Largest: ${formatMiB(maxBytes)}`);
  console.log(`Supabase Free limit: 50.00 MiB / file | 1,024.00 MiB total storage\n`);

  for (const row of rows) {
    if (!row.exists) {
      console.log(`  [MISSING] ${row.code}  ${row.storedPath}`);
    } else {
      const over = row.size > FREE_TIER_MAX_BYTES ? "  [EXCEEDS 50 MiB!]" : "";
      console.log(
        `  [READY]   ${row.code}  ${formatMiB(row.size).padStart(10)}  →  ${bucket}/${row.objectPath}${over}`
      );
    }
  }

  if (opts.dryRun) {
    console.log("\nDry run complete — no network requests made.");
    if (missingLocal > 0) {
      process.exitCode = 1;
    }
    return;
  }

  if (!supabaseUrl || !serviceKey) {
    console.error(
      "\nMissing Supabase credentials. Set NEXT_PUBLIC_SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY in .env.local or your shell."
    );
    process.exit(1);
  }
  if (!/^https?:\/\//i.test(supabaseUrl)) {
    console.error(`\nInvalid SUPABASE_URL / NEXT_PUBLIC_SUPABASE_URL: ${supabaseUrl}`);
    process.exit(1);
  }
  if (missingLocal > 0) {
    console.error(`\nAborting: ${missingLocal} local video file(s) missing.`);
    process.exit(1);
  }
  if (maxBytes > FREE_TIER_MAX_BYTES) {
    console.error(
      `\nWarning: largest file (${formatMiB(maxBytes)}) exceeds Supabase Free 50 MiB per-file limit.`
    );
  }

  console.log("");
  await ensurePrivateBucket(supabaseUrl, serviceKey, bucket, opts.noCreateBucket);
  const existing = opts.overwrite
    ? new Map()
    : await listExistingSeriesObjects(supabaseUrl, serviceKey, bucket);
  const tusEndpoints = getTusEndpoints(supabaseUrl);

  let uploaded = 0;
  let skipped = 0;
  let failed = 0;
  let verifiedSample = null;

  for (const row of rows) {
    const existingSize = existing.get(row.objectPath);
    if (!opts.overwrite && existing.has(row.objectPath) && existingSize === row.size) {
      console.log(`  [SKIP] ${row.code} already uploaded with matching size (${formatMiB(row.size)}).`);
      skipped++;
      if (!verifiedSample) verifiedSample = row.objectPath;
      continue;
    }

    try {
      await uploadFileViaTus(tusEndpoints, serviceKey, bucket, row, row.size);
      uploaded++;
      if (!verifiedSample) verifiedSample = row.objectPath;
    } catch (err) {
      failed++;
      console.error(`\n  [FAIL] ${row.code}: ${err instanceof Error ? err.message : String(err)}`);
    }
  }

  if (verifiedSample && failed === 0) {
    await verifySignedUrl(supabaseUrl, serviceKey, bucket, verifiedSample);
    console.log(`\nSigned-URL smoke check passed for ${bucket}/${verifiedSample}.`);
  }

  console.log(`\nDone — Uploaded: ${uploaded} | Skipped: ${skipped} | Failed: ${failed}`);
  if (failed > 0) {
    process.exit(1);
  }

  console.log("\nSet these environment variables in Netlify (Site Configuration → Environment Variables):");
  console.log(`  NEXT_PUBLIC_SUPABASE_URL=${supabaseUrl}`);
  console.log(`  SUPABASE_SERVICE_ROLE_KEY=<your service_role / sb_secret_ key>`);
  console.log(`  SUPABASE_STORAGE_BUCKET=${bucket}`);
  console.log("\nThen trigger a redeploy in Netlify so the live site streams all 14 private videos.");
}

main().catch((err) => {
  console.error(`\nError: ${err instanceof Error ? err.message : String(err)}`);
  process.exit(1);
});
