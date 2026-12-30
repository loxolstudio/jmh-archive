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
  which are enabled; `get_connector_setup_url` only returns the dashboard link. When a
  connector is enabled, calls go through the connector gateway and need
  `LOVABLE_API_KEY`. When Lovable does not provide one, users can bring their
  own key and store it in Secrets.
- **Secrets.** Lovable manages them. Do not put secret values in the repo.
<!-- LOVABLE:END -->

## Project decisions
- The 3D scenes in `src/scenes` are three.js / React Three Fiber and follow the `3d-game` skill; read it before changing them when it is listed. Why: flicker, freezes and lag in a three.js scene have causes the obvious fix misses.
- Scenes load lazily in the browser only, and pause when off screen. Why: the page server-renders and must stay light on phones.
- Phones get their own opening scene, `src/scenes/PhoneGlass.tsx`, in plain WebGL without three.js; wider screens use `HeroScene`. Why: refractive three.js glass redraws the scene several times a frame and its library delays the first screen on a phone.
- On phones the house is a film with a photo per step (`src/components/site/HouseFilm.tsx`), recorded frame by frame from `HouseScene`; record it again when the model changes. Why: loading and drawing three.js mid-scroll freezes a phone.
