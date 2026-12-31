import { SignJWT, jwtVerify } from "jose";

export const SESSION_COOKIE_NAME = "epack_academy_session";

export interface JwtSessionPayload {
  sid: string;
  sub: string;
  role: string;
  empCode: string;
  deptId: string;
}

function getSecretKey(): Uint8Array {
  const isProd =
    process.env.NODE_ENV === "production" ||
    Boolean(process.env.NETLIFY) ||
    Boolean(process.env.AWS_LAMBDA_FUNCTION_NAME) ||
    Boolean(process.env.VERCEL);

  const secret = process.env.AUTH_SECRET?.trim();
  if (isProd) {
    if (!secret || secret.length < 32) {
      throw new Error(
        "AUTH_SECRET must be set to a strong secret (at least 32 characters) in production."
      );
    }
    return new TextEncoder().encode(secret);
  }

  return new TextEncoder().encode(
    secret || "epack-eps-academy-local-dev-secret-change-in-production-64chars-min"
  );
}

export async function signSessionJwt(
  payload: JwtSessionPayload,
  expiresInSeconds = 60 * 60 * 24 * 7
): Promise<string> {
  return new SignJWT({
    sid: payload.sid,
    role: payload.role,
    empCode: payload.empCode,
    deptId: payload.deptId,
  })
    .setProtectedHeader({ alg: "HS256" })
    .setSubject(payload.sub)
    .setIssuedAt()
    .setExpirationTime(`${expiresInSeconds}s`)
    .sign(getSecretKey());
}

export async function verifySessionJwt(
  token: string
): Promise<JwtSessionPayload | null> {
  try {
    const { payload } = await jwtVerify(token, getSecretKey());
    if (
      typeof payload.sub !== "string" ||
      typeof payload.sid !== "string" ||
      typeof payload.role !== "string"
    ) {
      return null;
    }
    return {
      sid: payload.sid,
      sub: payload.sub,
      role: payload.role,
      empCode: typeof payload.empCode === "string" ? payload.empCode : "",
      deptId: typeof payload.deptId === "string" ? payload.deptId : "",
    };
  } catch {
    return null;
  }
}
