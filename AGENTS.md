<!-- LOVABLE:BEGIN -->
> [!IMPORTANT]
> This project is connected to [Lovable](https://lovable.dev). Avoid rewriting
> published git history — force pushing, or rebasing/amending/squashing commits
> that are already pushed — as it rewrites history on Lovable's side and the
> user will likely lose their project history.
>
> Commits you push to the connected branch sync back to Lovable and show up in
> the editor, so keep the branch in a working state.

## What Lovable manages

Rules outside this block are the project's own. Change the pieces below in
Lovable, not by hand. With the [Lovable MCP](https://mcp.lovable.dev)
connected, `send_message` asks Lovable to do it; otherwise ask the user to
use the editor.

- **Database.** Do not add or edit `supabase/migrations/` or `drizzle/`.
  Ask Lovable to change the schema.
- **Generated files.** Do not edit a file whose header says it is automatically
  generated.
- **AI gateway.** Keep model calls on Lovable's gateway, and keep
  `LOVABLE_API_KEY` out of browser code.
- **Connectors.** Lovable provides native connectors. `list_connectors` shows
  which are enabled; `add_connector` only returns the dashboard link. When a
  connector is enabled, calls go through the connector gateway and need
  `LOVABLE_API_KEY`. When Lovable does not provide one, users can bring their
  own key and store it in Secrets.
- **Secrets.** Lovable manages them. Do not put secret values in the repo.
<!-- LOVABLE:END -->

- Load site-wide analytics scripts through the root route head so they initialize once across pages.
- Keep expanded book copy in Markdown and render its editorial markers through the dedicated book component, preserving all supplied sections and mapping image paths to asset pointers.
- Use a collapsible contents menu below the desktop-navigation breakpoint so mobile chapter links remain available without covering the reading column.
- Reserve opening-header space with fixed responsive CSS values; do not use runtime header measurements for hero sizing, which can go stale and shift the hero off center.
- Bundle and preload the reading font with optional display rather than a remote font stylesheet, preventing late text reflow on fresh loads.
- Reuse the existing newsletter form in the avatar-led popup and author section; popup visibility is in-memory only so it needs no visitor storage.
- Give every book image explicit width and height so in-page anchor jumps land on the right section; lazy images without reserved space shift the layout mid-scroll.
