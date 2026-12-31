import { getCookie, setCookie, setResponseHeader } from "@tanstack/react-start/server";
import { z } from "zod";

const sessionCookie = "__Host-vibe-index";
const identity = z.object({ id: z.string().uuid() });
const session = z.object({
  access_token: z.string(),
  expires_in: z.number().int().positive(),
  user: identity,
});

function allowed(id: string) {
  return (process.env["INDEX_EDITOR_IDS"] ?? "")
    .split(",")
    .map((value) => value.trim())
    .includes(id);
}

async function auth(path: string, init: RequestInit = {}) {
  const host = process.env["INDEX_SUPABASE_URL"];
  const key = process.env["INDEX_SUPABASE_PUBLISHABLE"];
  if (!host || !key || !key.startsWith("sb_publishable_")) return null;
  const endpoint = new URL("/auth/v1/" + path, host);
  if (endpoint.protocol !== "https:" || !endpoint.hostname.endsWith(".supabase.co")) return null;
  const headers = new Headers(init.headers);
  headers.set("apikey", key);
  headers.set("content-type", "application/json");
  return fetch(endpoint, {
    ...init,
    headers,
    redirect: "error",
    signal: AbortSignal.timeout(10_000),
  });
}

export function noStore() {
  setResponseHeader("Cache-Control", "private, no-store");
  setResponseHeader("X-Robots-Tag", "noindex, nofollow");
}

export async function editor() {
  noStore();
  const token = getCookie(sessionCookie);
  if (!token) return null;
  const response = await auth("user", { headers: { Authorization: "Bearer " + token } });
  if (!response?.ok) return null;
  const user = identity.safeParse(await response.json());
  return user.success && allowed(user.data.id) ? user.data.id : null;
}

export async function signIn(email: string, password: string) {
  noStore();
  const response = await auth("token?grant_type=password", {
    method: "POST",
    body: JSON.stringify({ email, password }),
  });
  if (!response?.ok) return false;
  const data = session.safeParse(await response.json());
  if (!data.success || !allowed(data.data.user.id)) return false;
  setCookie(sessionCookie, data.data.access_token, {
    httpOnly: true,
    secure: true,
    sameSite: "strict",
    path: "/",
    maxAge: Math.min(3600, data.data.expires_in),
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
