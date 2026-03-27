import crypto from "crypto";

const SESSION_VERSION = 1;
const SESSION_TTL_MS = Number(process.env.ADMIN_SESSION_TTL_MS || 12 * 60 * 60 * 1000);

const getSessionSecret = () =>
  process.env.AUTH_SESSION_SECRET || process.env.CLERK_SECRET_KEY || "quickshow-admin-session";

const encode = (value) => Buffer.from(JSON.stringify(value)).toString("base64url");
const decode = (value) => JSON.parse(Buffer.from(value, "base64url").toString("utf-8"));

const sign = (payload) =>
  crypto.createHmac("sha256", getSessionSecret()).update(payload).digest("base64url");

export const createAdminSessionToken = ({ identifier }) => {
  const payload = encode({
    v: SESSION_VERSION,
    type: "admin",
    identifier,
    exp: Date.now() + SESSION_TTL_MS,
  });

  return `${payload}.${sign(payload)}`;
};

export const verifyAdminSessionToken = (token) => {
  try {
    if (!token || typeof token !== "string" || !token.includes(".")) {
      return null;
    }

    const [payload, signature] = token.split(".");
    const expectedSignature = sign(payload);

    if (!crypto.timingSafeEqual(Buffer.from(signature), Buffer.from(expectedSignature))) {
      return null;
    }

    const data = decode(payload);

    if (data.type !== "admin" || Number(data.exp) < Date.now()) {
      return null;
    }

    return data;
  } catch {
    return null;
  }
};
