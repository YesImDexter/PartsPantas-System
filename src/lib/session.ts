import { cookies } from "next/headers";
import { createSessionToken, verifySessionToken } from "@/lib/tokens";

const COOKIE_NAME = "pp_session";
const SESSION_DAYS = 30;

export { isValidPassword, createSessionToken } from "@/lib/tokens";
export { verifySessionToken } from "@/lib/tokens";

export async function setSessionCookie() {
  const store = await cookies();
  store.set(COOKIE_NAME, await createSessionToken(), {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    maxAge: SESSION_DAYS * 24 * 60 * 60,
    path: "/",
  });
}

export async function clearSessionCookie() {
  const store = await cookies();
  store.delete(COOKIE_NAME);
}

export async function isAuthenticated(): Promise<boolean> {
  const store = await cookies();
  return verifySessionToken(store.get(COOKIE_NAME)?.value);
}
