import crypto from "node:crypto";

export interface R2Config {
  endpoint: string;
  bucketName: string;
  accessKeyId: string;
  secretAccessKey: string;
  region: string;
  ttlSeconds: number;
}

const DEFAULT_TTL_SECONDS = 3600;
const MIN_TTL_SECONDS = 60;
const MAX_TTL_SECONDS = 86400;

function trim(val: string | undefined): string {
  return (val ?? "").trim();
}

export function getR2Config(): R2Config | null {
  const accountId = trim(process.env.R2_ACCOUNT_ID);
  const explicitEndpoint = trim(process.env.R2_ENDPOINT);
  const bucketName = trim(process.env.R2_BUCKET_NAME);
  const accessKeyId = trim(process.env.R2_ACCESS_KEY_ID);
  const secretAccessKey = trim(process.env.R2_SECRET_ACCESS_KEY);

  const endpoint = (
    explicitEndpoint || (accountId ? `https://${accountId}.r2.cloudflarestorage.com` : "")
  ).replace(/\/+$/, "");

  if (!endpoint || !bucketName || !accessKeyId || !secretAccessKey) {
    return null;
  }

  const parsedTtl = parseInt(trim(process.env.R2_PRESIGNED_TTL_SECONDS), 10);
  const ttlSeconds = Number.isFinite(parsedTtl)
    ? Math.max(MIN_TTL_SECONDS, Math.min(MAX_TTL_SECONDS, parsedTtl))
    : DEFAULT_TTL_SECONDS;

  return {
    endpoint,
    bucketName,
    accessKeyId,
    secretAccessKey,
    region: trim(process.env.R2_REGION) || "auto",
    ttlSeconds,
  };
}

export function isR2Configured(): boolean {
  return getR2Config() !== null;
}

/**
 * Maps a database `videos.file_path` value to a Cloudflare R2 object key.
 * - `r2://videos/series/foo.mp4` -> `videos/series/foo.mp4`
 * - `storage/videos/series/foo.mp4` -> `videos/series/foo.mp4`
 * - Local-only paths (e.g. `tmp://...` or `storage/videos/demo-eps-01.mp4`) -> `null`
 */
export function getR2ObjectKeyForStoredPath(storedPath: string): string | null {
  if (!storedPath) return null;
  const normalized = storedPath.replace(/\\/g, "/");

  if (normalized.startsWith("r2://")) {
    const key = normalized.slice("r2://".length).replace(/^\/+/, "");
    if (!key || key.includes("..")) return null;
    return key;
  }

  if (normalized.startsWith("storage/videos/series/")) {
    const key = normalized.slice("storage/".length);
    if (!key || key.includes("..")) return null;
    return key;
  }

  return null;
}

function encodeRfc3986(value: string): string {
  return encodeURIComponent(value).replace(
    /[!'()*]/g,
    (ch) => `%${ch.charCodeAt(0).toString(16).toUpperCase()}`
  );
}

function hmacSha256(key: Buffer | string, data: string): Buffer {
  return crypto.createHmac("sha256", key).update(data, "utf8").digest();
}

function sha256Hex(data: string): string {
  return crypto.createHash("sha256").update(data, "utf8").digest("hex");
}

function toAmzDate(date: Date): { amzDate: string; dateStamp: string } {
  const iso = date.toISOString().replace(/[:-]|\.\d{3}/g, "");
  return {
    amzDate: iso,
    dateStamp: iso.slice(0, 8),
  };
}

/**
 * Creates an AWS Signature V4 presigned URL for a private Cloudflare R2 object.
 * Uses only Node built-in `node:crypto` (zero extra dependencies for lean Netlify bundles).
 */
export function createR2PresignedUrl(params: {
  method: "GET" | "HEAD" | "PUT";
  key: string;
  contentType?: string;
  expiresInSeconds?: number;
  now?: Date;
  config?: R2Config;
}): string {
  const cfg = params.config ?? getR2Config();
  if (!cfg) {
    throw new Error("Cloudflare R2 is not configured.");
  }

  const endpointUrl = new URL(cfg.endpoint);
  const host = endpointUrl.host;
  const cleanKey = params.key.replace(/^\/+/, "");
  const encodedBucket = encodeRfc3986(cfg.bucketName);
  const encodedKeyPath = cleanKey.split("/").map(encodeRfc3986).join("/");
  const basePath = endpointUrl.pathname.replace(/\/+$/, "");
  const canonicalUri = `${basePath}/${encodedBucket}/${encodedKeyPath}`;

  const { amzDate, dateStamp } = toAmzDate(params.now ?? new Date());
  const credentialScope = `${dateStamp}/${cfg.region}/s3/aws4_request`;
  const expires = Math.max(
    MIN_TTL_SECONDS,
    Math.min(MAX_TTL_SECONDS, Math.round(params.expiresInSeconds ?? cfg.ttlSeconds))
  );

  const queryParams: Array<[string, string]> = [
    ["X-Amz-Algorithm", "AWS4-HMAC-SHA256"],
    ["X-Amz-Credential", `${cfg.accessKeyId}/${credentialScope}`],
    ["X-Amz-Date", amzDate],
    ["X-Amz-Expires", String(expires)],
    ["X-Amz-SignedHeaders", "host"],
  ];

  if (params.method === "GET" && params.contentType) {
    queryParams.push(["response-content-type", params.contentType]);
  }

  const canonicalQueryString = queryParams
    .map(([k, v]) => [encodeRfc3986(k), encodeRfc3986(v)] as const)
    .sort(([ak, av], [bk, bv]) => (ak < bk ? -1 : ak > bk ? 1 : av < bv ? -1 : av > bv ? 1 : 0))
    .map(([k, v]) => `${k}=${v}`)
    .join("&");

  const canonicalRequest = [
    params.method,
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
  const signature = crypto.createHmac("sha256", kSigning).update(stringToSign, "utf8").digest("hex");

  return `${endpointUrl.protocol}//${host}${canonicalUri}?${canonicalQueryString}&X-Amz-Signature=${signature}`;
}
