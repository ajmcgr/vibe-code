import { useServerFn } from "@tanstack/react-start";
import { useId, useState, type FormEvent } from "react";
import { Button } from "@/components/ui/button";
import { subscribeToNewsletter } from "@/lib/newsletter.functions";

export function NewsletterForm({
  popup = false,
  center = false,
}: {
  popup?: boolean;
  center?: boolean;
}) {
  const emailId = useId();
  const subscribe = useServerFn(subscribeToNewsletter);
  const [email, setEmail] = useState("");
  const [sending, setSending] = useState(false);
  const [done, setDone] = useState<"subscribed" | "already" | null>(null);
  const [error, setError] = useState("");

  async function onSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (sending) return;
    setError("");
    setSending(true);
    try {
      const result = await subscribe({ data: { email } });
      setDone(result.status);
      setEmail("");
    } catch (err) {
      setError(
        err instanceof Error && err.message
          ? err.message
          : "Couldn't sign you up right now. Please try again.",
      );
    } finally {
      setSending(false);
    }
  }

  return (
    <div className="mt-8">
      {done ? (
        <p aria-live="polite" className="mt-3 text-[15px] text-foreground">
          {done === "already"
            ? "You're already on the list — thanks for reading."
            : "You're in. Check your inbox to confirm if you don't see the next issue."}
        </p>
      ) : (
        <>
          <form
            onSubmit={onSubmit}
            className={`mt-3 flex max-w-md flex-wrap items-center gap-3 ${center ? "mx-auto" : ""}`}
          >
            <label htmlFor={emailId} className="sr-only">
              Email address
            </label>
            <input
              id={emailId}
              name="email"
              type="email"
              required
              autoComplete="email"
              placeholder="you@example.com"
              value={email}
              onChange={(event) => setEmail(event.target.value)}
              className="min-h-11 w-full min-w-0 flex-1 rounded-button border border-border bg-background px-4 text-base text-foreground placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-ring"
            />
            <Button
              type="submit"
              disabled={sending}
              className={`min-h-11 shrink-0 rounded-button px-6 text-base font-medium ${popup ? "w-full" : ""}`}
            >
              {sending ? "Signing up…" : popup ? "Get Alex’s newsletter" : "Subscribe"}
            </Button>
          </form>
          <p
            aria-live="polite"
            className={`mt-2 min-h-4 text-xs text-destructive ${center ? "text-center" : ""}`}
          >
            {error}
          </p>
          <p className={`text-xs text-muted-foreground ${center ? "text-center" : ""}`}>
            Unsubscribe anytime.
          </p>
        </>
      )}
    </div>
  );
}
