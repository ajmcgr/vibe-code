import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { editor, signIn, signOut } from "./admin.server";
import { ingest } from "./ingest.server";
import { month, sections, sources } from "./model";
import { db, editorReports, makeDraft, post, recentSnapshots } from "./store.server";

const run = z.object({
  ran_at: z.string(),
  outcome: z.enum(["ready", "duplicate", "failed"]),
  detail: z.string(),
});

export const adminStatus = createServerFn({ method: "GET" }).handler(async () => {
  if (!(await editor())) return null;
  const [runs, reports, history] = await Promise.all([
    db("index_runs?select=ran_at,outcome,detail&order=id.desc&limit=20"),
    editorReports(),
    recentSnapshots(60),
  ]);
  return {
    runs: z.array(run).parse(runs),
    reports,
    history,
    sources: sources.map((source) => {
      const key = "INDEX_" + source.toUpperCase();
      return {
        source,
        configured: Boolean(process.env[key + "_URL"] && process.env[key + "_TOKEN"]),
      };
    }),
  };
});

export const adminLogin = createServerFn({ method: "POST" })
  .validator(
    z.object({ email: z.string().trim().email().max(254), password: z.string().min(1).max(600) }),
  )
  .handler(({ data }) => signIn(data.email, data.password));

export const adminLogout = createServerFn({ method: "POST" }).handler(() => signOut());

export const adminIngest = createServerFn({ method: "POST" }).handler(async () => {
  if (!(await editor())) return { ok: false as const, detail: "Sign in again to continue." };
  return ingest();
});

export const adminDraft = createServerFn({ method: "POST" })
  .validator(month)
  .handler(async ({ data }) => {
    if (!(await editor())) return false;
    if (data >= new Date().toISOString().slice(0, 7)) return false;
    return makeDraft(data);
  });

export const adminEdit = createServerFn({ method: "POST" })
  .validator(
    z.object({
      period: month,
      version: z.number().int().nonnegative(),
      sections,
      action: z.enum(["save", "publish", "correct"]),
      note: z.string().trim().max(1_000),
      approved: z.boolean(),
    }),
  )
  .handler(async ({ data }) => {
    const id = await editor();
    if (!id) return { ok: false, message: "Sign in again to continue." };
    if (data.action !== "save" && (!data.approved || !data.sections[0] || !data.sections[7])) {
      return {
        ok: false,
        message:
          "Review the edition, write an executive summary and key findings, then confirm approval.",
      };
    }
    if (data.action === "correct" && !data.note)
      return { ok: false, message: "Enter a public correction note." };
    const ok = await post("rpc/index_edit_report", {
      p_period: data.period + "-01",
      p_version: data.version,
      p_sections: data.sections,
      p_action: data.action,
      p_note: data.action === "correct" ? data.note : null,
      p_editor: id,
    });
    return ok === true
      ? { ok: true, message: data.action === "save" ? "Draft saved." : "Edition published." }
      : { ok: false, message: "This edition changed. Reload and reconcile your edits." };
  });
