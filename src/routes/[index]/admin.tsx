import { createFileRoute, useRouter } from "@tanstack/react-router";
import { useState, type FormEvent } from "react";
import { ReportContent } from "@/components/research/Research";
import {
  adminDraft,
  adminEdit,
  adminIngest,
  adminLogin,
  adminLogout,
  adminStatus,
} from "@/lib/research/admin.functions";
import { definitions, metrics, previousMonth, sectionNames } from "@/lib/research/model";
import { date, periodName, site } from "@/lib/research/presentation";

export const Route = createFileRoute("/index/admin")({
  loader: () => adminStatus(),
  head: () => ({
    meta: [
      { title: "Research administration | Vibe Code Index" },
      { name: "robots", content: "noindex, nofollow" },
    ],
  }),
  component: Admin,
});

type EditorState = NonNullable<Awaited<ReturnType<typeof adminStatus>>>;

function Admin() {
  const state = Route.useLoaderData();
  const router = useRouter();
  const [status, setStatus] = useState("");
  const [busy, setBusy] = useState(false);
  const [period, setPeriod] = useState(() => previousMonth(new Date().toISOString()));

  const run = async (action: () => Promise<string>) => {
    setBusy(true);
    setStatus("");
    try {
      setStatus(await action());
      await router.invalidate();
    } catch {
      setStatus("The request failed. Check the Index configuration and try again.");
    } finally {
      setBusy(false);
    }
  };

  const login = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const values = new FormData(event.currentTarget);
    void run(async () => {
      const ok = await adminLogin({
        data: { email: String(values.get("email")), password: String(values.get("password")) },
      });
      return ok ? "Signed in." : "Sign-in failed or access has not been granted.";
    });
  };

  return (
    <main className="research-wrap">
      <header className="research-hero">
        <h1>Research administration</h1>
      </header>
      <p role="status">{status}</p>
      {!state ? (
        <section className="research-section">
          <h2>Editor sign-in</h2>
          <form className="research-form" onSubmit={login}>
            <label>
              Email <input name="email" type="email" autoComplete="username" required />
            </label>
            <label>
              Password{" "}
              <input name="password" type="password" autoComplete="current-password" required />
            </label>
            <button className="research-button primary" disabled={busy}>
              Sign in
            </button>
          </form>
        </section>
      ) : (
        <>
          <section className="research-section">
            <h2>Data operations</h2>
            <p>Last successful capture {state.history[0]?.capturedAt ?? "unavailable"}.</p>
            <ul className="research-list">
              {state.sources.map(({ source, configured }) => (
                <li key={source}>
                  {source} · {configured ? "configured" : "configuration missing"} · latest source
                  observation {state.history[0]?.sourceTimes[source] ?? "unavailable"}
                </li>
              ))}
            </ul>
            <div className="research-actions">
              <button
                className="research-button primary"
                disabled={busy}
                onClick={() =>
                  void run(async () => {
                    const result = await adminIngest();
                    return result.ok ? "Ingestion " + result.outcome : result.detail;
                  })
                }
              >
                Run ingestion
              </button>
              <button
                className="research-button"
                disabled={busy}
                onClick={() =>
                  void run(async () => {
                    await adminLogout();
                    return "Signed out.";
                  })
                }
              >
                Sign out
              </button>
            </div>
            <details className="mt-4">
              <summary>Ingestion log and data quality</summary>
              <ul className="research-list">
                {state.runs.map(({ ran_at, outcome, detail }, i) => (
                  <li key={ran_at + i}>
                    {ran_at} · {outcome} · {detail}
                  </li>
                ))}
              </ul>
              <ul className="research-list">
                {state.history[0]?.warnings.map((warning) => (
                  <li key={warning}>{warning}</li>
                ))}
              </ul>
              <ul className="research-list">
                {metrics.map((key) => (
                  <li key={key}>
                    {definitions[key].title} ·{" "}
                    {state.history[0]?.metrics[key].value ?? "unavailable"}
                  </li>
                ))}
              </ul>
            </details>
          </section>
          <section className="research-section">
            <h2>Monthly snapshots and drafts</h2>
            <details>
              <summary>Recent immutable captures</summary>
              <ul className="research-list">
                {state.history.map((snapshot) => (
                  <li key={snapshot.day}>
                    {snapshot.capturedAt} · {snapshot.metrics.indexed.value} indexed products
                  </li>
                ))}
              </ul>
            </details>
            <form
              className="research-form"
              onSubmit={(event) => {
                event.preventDefault();
                void run(async () =>
                  (await adminDraft({ data: period }))
                    ? "Draft available."
                    : "No eligible month-end capture.",
                );
              }}
            >
              <label>
                Reporting month{" "}
                <input
                  type="month"
                  required
                  value={period}
                  onChange={(event) => setPeriod(event.target.value)}
                />
              </label>
              <button className="research-button" disabled={busy}>
                Generate draft
              </button>
            </form>
          </section>
          <section className="research-section">
            <h2>Manage reports</h2>
            {state.reports.map((row) => (
              <Edition
                key={row.period + "-" + row.draft_version}
                row={row}
                done={() => router.invalidate()}
              />
            ))}
          </section>
        </>
      )}
    </main>
  );
}

function Edition({
  row,
  done,
}: {
  row: EditorState["reports"][number];
  done: () => Promise<void>;
}) {
  const period = row.period.slice(0, 7);
  const [sections, setSections] = useState(row.draft ?? sectionNames.map(() => ""));
  const [note, setNote] = useState("");
  const [approved, setApproved] = useState(false);
  const [message, setMessage] = useState("");
  const [busy, setBusy] = useState(false);
  const [preview, setPreview] = useState(false);

  const submit = async (action: "save" | "publish" | "correct") => {
    setBusy(true);
    try {
      const result = await adminEdit({
        data: { period, version: row.draft_version ?? 0, action, sections, note, approved },
      });
      setMessage(result.message);
      if (result.ok) await done();
    } catch {
      setMessage("The report update failed.");
    } finally {
      setBusy(false);
    }
  };

  const finding = row.published_sections?.[7];
  const citation = site + "/index/reports/" + period;
  const distribution = finding
    ? [
        [
          "X",
          finding.length <= 235
            ? finding + "\n" + citation
            : "Read the key findings from the " +
              periodName(period) +
              " Vibe Code Index report.\n" +
              citation,
        ],
        [
          "LinkedIn",
          "From the Vibe Code Index · " + periodName(period) + "\n\n" + finding + "\n\n" + citation,
        ],
        [
          "Threads",
          "From the " +
            periodName(period) +
            " Vibe Code Index report.\n\n" +
            finding +
            "\n" +
            citation,
        ],
        [
          "Newsletter",
          "Subject: The Monthly Vibe Code Report · " +
            periodName(period) +
            "\n\n" +
            finding +
            "\n\nRead the report: " +
            citation,
        ],
      ]
    : [];

  return (
    <details className="my-5">
      <summary>
        {periodName(period)} · {row.published_at ? "Published " + date(row.published_at) : "Draft"}
      </summary>
      <form
        className="research-form"
        onSubmit={(event) => {
          event.preventDefault();
          void submit("save");
        }}
      >
        {sectionNames.map((title, i) => (
          <label key={title}>
            {title}
            <textarea
              rows={3}
              maxLength={8000}
              value={sections[i]}
              onChange={(event) => {
                const value = event.target.value;
                setSections((entries) => entries.map((entry, j) => (j === i ? value : entry)));
              }}
            />
          </label>
        ))}
        {row.published_at && (
          <label>
            Public correction note{" "}
            <input
              value={note}
              maxLength={1000}
              onChange={(event) => setNote(event.target.value)}
            />
          </label>
        )}
        <label style={{ display: "flex", alignItems: "center" }}>
          <input
            style={{ width: "auto" }}
            type="checkbox"
            checked={approved}
            onChange={(event) => setApproved(event.target.checked)}
          />
          I reviewed and approve this edition for publication.
        </label>
        <div className="research-actions">
          <button className="research-button" disabled={busy}>
            Save draft
          </button>
          <button type="button" className="research-button" onClick={() => setPreview(!preview)}>
            {preview ? "Hide preview" : "Preview report"}
          </button>
          <button
            type="button"
            className="research-button primary"
            disabled={!approved || busy}
            onClick={() => void submit(row.published_at ? "correct" : "publish")}
          >
            {row.published_at ? "Publish correction" : "Approve and publish"}
          </button>
        </div>
        <p role="status">{message}</p>
      </form>
      {preview && (
        <ReportContent
          preview
          edition={{
            period,
            sections,
            published_at: row.published_at ?? row.frozen.payload.capturedAt,
            frozen: row.frozen.payload,
            previous: row.previous?.payload ?? null,
            corrections: row.corrections,
          }}
        />
      )}
      {!!row.corrections.length && (
        <ul className="research-list">
          {row.corrections.map(({ at, note }, i) => (
            <li key={at + i}>
              {date(at)} · {note}
            </li>
          ))}
        </ul>
      )}
      {!!distribution.length && (
        <div className="research-form">
          <h3>Distribution drafts</h3>
          {distribution.map(([channel, copy]) => (
            <label key={channel}>
              {channel}
              <textarea readOnly rows={4} value={copy} />
            </label>
          ))}
        </div>
      )}
    </details>
  );
}
