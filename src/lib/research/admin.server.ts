import { getCookie, setCookie, setResponseHeader } from "@tanstack/react-start/server";
import { z } from "zod";
import { authRequest, passwordSession } from "./supabase.server";

const sessionCookie = "__Host-vibe-index";
const identity = z.object({ id: z.string().uuid() });
function allowed(id: string) {
  return (process.env["INDEX_EDITOR_IDS"] ?? "")
    .split(",")
    .map((value) => value.trim())
    .includes(id);
}

export function noStore() {
  setResponseHeader("Cache-Control", "private, no-store");
  setResponseHeader("X-Robots-Tag", "noindex, nofollow");
}

export async function editor() {
  noStore();
  const token = getCookie(sessionCookie);
  if (!token) return null;
  const response = await authRequest("user", { headers: { Authorization: "Bearer " + token } });
  if (!response?.ok) return null;
  const user = identity.safeParse(await response.json());
  return user.success && allowed(user.data.id) ? user.data.id : null;
}

export async function signIn(email: string, password: string) {
  noStore();
  const session = await passwordSession(email, password);
  if (!session || !allowed(session.user.id)) return false;
  setCookie(sessionCookie, session.access_token, {
    httpOnly: true,
    secure: true,
    sameSite: "strict",
    path: "/",
    maxAge: Math.min(3600, session.expires_in),
  });
  return true;
}

export function signOut() {
  noStore();
  setCookie(sessionCookie, "", {
    httpOnly: true,
    secure: true,
    sameSite: "strict",
    path: "/",
    maxAge: 0,
  });
}
