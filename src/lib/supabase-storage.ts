export interface SupabaseStorageConfig {
  url: string;
  serviceRoleKey: string;
  bucket: string;
  signedUrlTtlSeconds: number;
}

const DEFAULT_BUCKET = "training-videos";
const DEFAULT_SIGNED_URL_TTL_SECONDS = 3600;
const MIN_TTL_SECONDS = 60;
const MAX_TTL_SECONDS = 86400;
const BUCKET_NAME_RE = /^[a-zA-Z0-9._-]+$/;

function clampTtl(raw: string | undefined): number {
  const parsed = Number.parseInt((raw || "").trim(), 10);
  if (!Number.isFinite(parsed)) return DEFAULT_SIGNED_URL_TTL_SECONDS;
  return Math.min(MAX_TTL_SECONDS, Math.max(MIN_TTL_SECONDS, parsed));
}

export function getSupabaseStorageConfig(): SupabaseStorageConfig | null {
  const url = (
    process.env.SUPABASE_URL ||
    process.env.NEXT_PUBLIC_SUPABASE_URL ||
    ""
  )
    .trim()
    .replace(/\/+$/, "");

  const serviceRoleKey = (process.env.SUPABASE_SERVICE_ROLE_KEY || "").trim();
  const bucket = (process.env.SUPABASE_STORAGE_BUCKET || DEFAULT_BUCKET).trim();

  if (!url || !serviceRoleKey) return null;
  if (!/^https?:\/\//i.test(url)) return null;
  if (!BUCKET_NAME_RE.test(bucket)) return null;

  return {
    url,
    serviceRoleKey,
    bucket,
    signedUrlTtlSeconds: clampTtl(process.env.SUPABASE_SIGNED_URL_TTL_SECONDS),
  };
}

export function isSupabaseStorageConfigured(): boolean {
  return getSupabaseStorageConfig() !== null;
}

export function getSupabaseObjectPathForStoredPath(storedPath: string): string | null {
  if (!storedPath) return null;
  const normalized = storedPath.replace(/\\/g, "/").trim();
  if (!normalized || normalized.startsWith("tmp://")) return null;

  let relative: string;
  if (normalized.startsWith("supabase://")) {
    relative = normalized.slice("supabase://".length);
  } else if (normalized.startsWith("storage/videos/")) {
    relative = normalized.slice("storage/videos/".length);
  } else {
    return null;
  }

  relative = relative.replace(/^\/+/, "");
  if (!relative) return null;

  const segments = relative.split("/");
  for (const seg of segments) {
    if (!seg || seg === "." || seg === ".." || /[\u0000-\u001f\u007f]/.test(seg)) {
      return null;
    }
  }

  return segments.join("/");
}

function encodeStoragePath(objectPath: string): string {
  return objectPath
    .split("/")
    .map((segment) => encodeURIComponent(segment))
    .join("/");
}

function resolveSignedUrl(baseUrl: string, rawSignedUrl: string): string | null {
  if (/^https?:\/\//i.test(rawSignedUrl)) return rawSignedUrl;
  if (rawSignedUrl.startsWith("/storage/v1/")) return `${baseUrl}${rawSignedUrl}`;
  if (rawSignedUrl.startsWith("/object/")) return `${baseUrl}/storage/v1${rawSignedUrl}`;
  return null;
}

export async function createSupabaseSignedVideoUrl(
  objectPath: string,
  options?: { expiresInSeconds?: number }
): Promise<{ url: string } | { error: string; status: number }> {
  const config = getSupabaseStorageConfig();
  if (!config) {
    return {
      error: "Supabase Storage is not configured on this server.",
      status: 503,
    };
  }

  const safeObjectPath = getSupabaseObjectPathForStoredPath(`supabase://${objectPath}`);
  if (!safeObjectPath) {
    return { error: "Invalid video object path.", status: 400 };
  }

  const expiresIn = options?.expiresInSeconds
    ? Math.min(MAX_TTL_SECONDS, Math.max(MIN_TTL_SECONDS, Math.floor(options.expiresInSeconds)))
    : config.signedUrlTtlSeconds;

  const endpoint = `${config.url}/storage/v1/object/sign/${encodeURIComponent(
    config.bucket
  )}/${encodeStoragePath(safeObjectPath)}`;

  try {
    const res = await fetch(endpoint, {
      method: "POST",
      headers: {
        apikey: config.serviceRoleKey,
        Authorization: `Bearer ${config.serviceRoleKey}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({ expiresIn }),
      cache: "no-store",
      signal: AbortSignal.timeout(10000),
    });

    const text = await res.text();
    let payload: Record<string, unknown> = {};
    try {
      payload = text ? (JSON.parse(text) as Record<string, unknown>) : {};
    } catch {
      payload = {};
    }

    if (!res.ok) {
      const msg = String(payload.message || payload.error || "").toLowerCase();
      const statusCode = String(payload.statusCode || res.status);
      if (
        res.status === 404 ||
        statusCode === "404" ||
        msg.includes("not found") ||
        msg.includes("nosuchkey")
      ) {
        return {
          error: "Training video file unavailable on Supabase Storage.",
          status: 404,
        };
      }
      if (res.status === 401 || res.status === 403) {
        return {
          error: "Supabase Storage rejected server credentials.",
          status: 502,
        };
      }
      return {
        error: "Failed to sign video stream URL from Supabase Storage.",
        status: 502,
      };
    }

    const rawSigned =
      typeof payload.signedURL === "string"
        ? payload.signedURL
        : typeof payload.signedUrl === "string"
          ? payload.signedUrl
          : "";

    const resolved = rawSigned ? resolveSignedUrl(config.url, rawSigned) : null;
    if (!resolved) {
      return {
        error: "Supabase Storage returned an invalid signed URL.",
        status: 502,
      };
    }

    return { url: resolved };
  } catch {
    return {
      error: "Unable to reach Supabase Storage to sign this video stream.",
      status: 502,
    };
  }
}
