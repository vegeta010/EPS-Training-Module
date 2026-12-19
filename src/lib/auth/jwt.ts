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
  const secret =
    process.env.AUTH_SECRET ||
    "epack-eps-academy-local-dev-secret-change-in-production-64chars-min";
  return new TextEncoder().encode(secret);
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
