# Changelog

## [Unreleased]

### Fixed
- Polling `/api/logs` with `after_id` no longer skips entries written in the same second.
- Live view on the Logs page no longer repeats old rows. New rows appear on top, and none are lost when many arrive at once.
- The installed app starts on a PC without the Visual C++ runtime (BUG-139).
- Closing the installed app stops its whole server (BUG-136).
- On start, the installed app no longer opens PowerShell windows, and it reports a port that another
  program holds instead of connecting to that program.

### Changed
- The installed app's backend port is now 11304 (was 11250, which the fleet registry reserves for
  pinokio-mcp). Registered as `onenote-mcp-native`. The browser sign-in returns to
  `http://localhost:11304/api/auth/callback`; if Microsoft rejects it, add that address to your app
  registration. Installed copies keep 11250 until a new installer is built.

## [1.3.0] - 2026-10-07

### Added
- **Guided onboarding on the dashboard** (red "Complete setup" button until done, three steps):
  1. register your own free Microsoft app - guided, with a box for the client ID (each user must have
     their own; stored in the app-data folder, no `.env` editing), 2. sign in to your OneNote,
  3. connect your AI tools. The banner states plainly that the app and backend running does not
  give Claude/Cursor access.
- **Settings > AI tools** panel and `GET/POST /api/mcp-clients[/register|/unregister]`: detect,
  register and remove OneNote MCP in Claude Desktop, Cursor, Antigravity, Windsurf, OpenCode and
  Claude Code at any time (same engine as the installer page).
- `GET/POST /api/auth/config` and Settings > Microsoft app registration.

### Security
- **Secrets are encrypted at rest** with Windows DPAPI (current-user): the Microsoft client ID, the
  sign-in cache (refresh token) and the access-token file. Other users, backups and copied folders
  cannot read them; existing plaintext files migrate on next write. The client ID is never returned
  by the API (only its last 4 characters) and the UI field never shows it again.
- Removed a partial client-ID reference from `docs/AUTH_INVESTIGATION.md`.

### Fixed
- **Installed app kept its sign-in cache, search index and exports in the temp folder.** They now
  live in `%LOCALAPPDATA%\com.sandraschi.onenote-mcp`, shared with the stdio process an AI client
  starts. (Source checkouts still use the repo root.) Existing installed-app users sign in again once.
- **Browser sign-in used a hardcoded dev port (10907)**; the installed app's backend listens on
  11250. The redirect now follows the backend's own port.
- The borrowed Graph Explorer client ID default is gone (its tokens are rejected for OneNote);
  without a registration the app says what to do instead of failing obscurely.
- Registering in Claude Code from the installer script errored under Windows PowerShell 5.1, and
  the installer's config-safety check wrongly skipped configs containing a `/*` inside a string.
- Dashboard hero showed a hardcoded "16 MCP tools" (actual count is shown now).

## [1.2.0] - 2026-10-07

### Added
- **Windows installer registers OneNote MCP in your AI tools.** A new installer page (checkbox,
  on by default) adds it to every detected client: Claude Desktop, Cursor, Antigravity, Windsurf,
  OpenCode, and Claude Code via its CLI. Merge-only with timestamped backups; uninstall removes
  the entries. `/S` registers silently, `/NOMCP` skips. Registered over stdio: no `uv` or Python
  needed, and it works whether or not the app is running.
- The bundled backend exe now serves MCP over stdio when launched with `MCP_TRANSPORT=stdio`
  (the app itself still gets HTTP); the build gates on a real stdio initialize + tools/list.
- `install.ps1` (Claude Desktop add-on) installs `uv` automatically when missing.

### Changed
- Web UI: bun instead of npm (`bun.lock`), WCAG-contrast text colours, no tiny label text, the
  real API origin is shown instead of a hardcoded dev port.
- Removed an unused self-referencing `file:..` dependency from `web_sota`.

### Fixed
- 16 pyright errors in `markup.py` that failed the CI type gate.

## [1.1.1] - 2026-10-07

Packaging-only release: the v1.1.0 `.mcpb` could not start in Claude Desktop.

### Fixed
- `.mcpb` manifest used `${PWD}` (not expanded by Claude Desktop) and launched the HTTP
  sidecar `run_server.py`. It now uses `${__dirname}` and starts `python -m onenote_mcp` over stdio.
- Bundle no longer ships `pack.ps1`, `verify_pack.py`, `run_server.py`.

### Added
- One-line install for Claude Desktop (Windows): `irm .../releases/latest/download/install.ps1 | iex`.
  Release now carries `onenote-mcp.mcpb` (stable name) and `install.ps1` (SHA256 pinned).
- `pack.ps1` rejects manifests with non-spec `${...}` variables and launch-tests the unpacked
  bundle as `python -m onenote_mcp`.
- README/INSTALL: `uvx` config for Cursor, VS Code, Claude Code.

## [1.1.0] - 2026-10-06

Driven by the Glama scrape/email loop: Glama flagged missing notebook CRUD and weak
`behavior` / `usage_guidelines` tool-description scores. 19 -> 26 tools.

### Added (Markdown + links)
- Markdown in/out: `content_format="markdown"` on `onenote_create_page`, `onenote_append_page`
  and `onenote_update_page`; `output_format="markdown"` on `onenote_get_page`. New
  `markup.py` (markdown-it-py + BeautifulSoup): raw HTML in Markdown input is escaped;
  `- [ ]` / `- [x]` become OneNote to-do paragraphs and read back as task items; tables, nested
  and ordered lists, code blocks, links and strikethrough supported. The reader understands
  OneNote's restyled output (`<span style=...>` for bold/italic/code, consolas code paragraphs,
  stray U+FFFC), found by a live round trip.
- `onenote_get_links` (web + `onenote:` desktop links for a notebook or page) and the same
  links in `onenote_get_page` output. Sections return no links on personal accounts.
- `markdown-it-py` is now a declared dependency (was only present transitively).
- `tests/conftest.py` `graph` fixture (shared mocked Graph). Test suite 18 -> 62.

### Added
- `onenote_create_notebook`, `onenote_create_section`, `onenote_create_section_group`,
  `onenote_list_section_groups`, `onenote_update_page` (PATCH one element / retitle),
  `onenote_delete_page`. Names are validated locally against Graph's documented rules
  before any request. All verified live against a real account.
- `onenote_get_page(include_ids=True)`: stamps element ids, which `onenote_update_page` needs.
- Graph error code + message now reach the agent (httpx hid the body, e.g. "400 Bad Request"
  became "Graph 400 20134: ... not a valid updateable element").
- `tests/test_graph_crud.py`: 18 mocked-Graph tests (no live OneNote needed).

### Fixed
- Desktop installer: the installed app killed itself ~7 s after launch (`free_port` matched its
  own process name `onenote-mcp-native`); it also spawned its backend on the dev port 10907.
  Now image-scoped kills that exclude its own PID, no blind port-PID kills, a dedicated operator
  port (11250, registered as `onenote-mcp-native`), and the backend is stopped and reaped on
  `ExitRequested` as well as `Exit`. `run_server.py` honours `PORT`. Smoke test 12/12.
- `/api/v1/health`, `/api/status`, `/api/capabilities` and `/api/diagnostics` reported a hand-kept
  list of 19 tools while 26 were registered (found by running the packed bundle). They now read
  the tool list from FastMCP; a regression test compares them with `list_tools()`.
- `mcpb/pyproject.toml` (the dependency set the bundle installs) was stale: no `markdown-it-py`,
  `fastmcp>=3.2`, version 1.0.0. Aligned with the root project.
- Bundle prompts (`mcpb/assets/prompts`) covered 12 of 19 tools; now 26 of 26 (138 examples, each
  validated against the live tool schema), plus 1.1 sections in `system.md` and `user.md`.
- A page whose title Graph returns as "" (briefly, right after creation) now shows `Page <id>`.
- `onenote_create_page` posted to `/notebooks/{id}/pages`, which Graph does not document;
  it now creates the page in `section_id` (new optional arg) or the notebook's default
  section. The title is now HTML-escaped.
- `onenote_list_pages` / `onenote_list_sections` ignored `@odata.nextLink`, silently
  truncating large sections (verified live: a 26-page section returned 20).
- Tool annotations used the non-standard `{"readonly": True}`, so every tool advertised
  `readOnlyHint=None`. Now real MCP hints (`readOnlyHint`, `destructiveHint`,
  `openWorldHint`); `onenote_export` and `onenote_index_start` are no longer marked read-only.

### Changed
- Docstrings for `onenote_get_notebook`, `onenote_list_pages`, `show_notebooks_card` and
  all new tools carry When to use / When NOT to use / Behavior sections.

### Not added
- Deleting or renaming a notebook, section or section group: Graph v1.0 has no endpoint.
- Deleting one page element: Graph rejects the `delete` patch action (20122); replace with an
  empty paragraph instead.
- Section copy (`copyToNotebook`): returns 501 on personal Microsoft accounts (live-tested,
  same and different notebook), so it could not be verified and is not shipped.

## [1.0.4] - 2026-09-26

### Added
- Markdown backup: `onenote_export|export_status` tools + `POST /api/export`
  + status (background job, per-notebook or all, front-matter Markdown +
  index, Windows-safe names) + Settings backup section with progress.
  19 tools total.
- Grounded chat: `POST /api/llm/chat` accepts `context_ids` (up to 3 pages,
  stripped + truncated, injected as ground-truth system context); viewer
  "Ask about this page" deep-links to `/chat?with=` with a removable chip.
- Recent changes feed: `onenote_recent` tool + `GET /api/recent` (TOC walk,
  newest first, 7/30-day window) + Recent page in sidebar (the domain inbox).
- ASGI access log into the activity ring (method/path/status/duration;
  health/log noise excluded) + audit lines for page create/append.
- Status KPIs: live notebook count + search-index state; standard sidebar
  (top collapse toggle, backend dot, unique icons); dashboard hero text.

### Assfix 2026-09-25 (66 -> ~85, SOTA)
- `data/` + `*.sqlite3` + `.coverage` gitignored (index DB must never commit).
- Session-context tool counts 13 -> 15 (second drift in 2 days).
- README mirror re-synced (mcp-central-docs project page).
- Deferred (documented): Inbox page, output_schema, dialogic retype;
  ghaudit stale, thin coverage, no shortcuts.

### Added
- Dedicated Search page (`/search`, sidebar): big input, Title/Full-text
  modes, notebook filter, sort, 25/page pagination, CSV export, snippets,
  index build + progress. Notebooks header box navigates there; result
  clicks deep-link back (`/notebooks?page=`).
- Append-to-note: `onenote_append_page` tool + `PATCH /api/pages/{id}/append`
  (plain text in, Graph PATCH commands) + viewer append box with reload.
  16 tools total.
- Local full-text search: SQLite FTS5 index over page bodies
  (`src/onenote_mcp/search_index.py`, incremental, stopword-safe quoting),
  `onenote_index_start|status` tools, `POST /api/index` +
  `GET /api/index/status`, `mode=fulltext` on search (tool + REST + UI with
  snippet rows, index button + progress). 15 tools total.
- Browser auth-code sign-in (`GET /api/auth/login` + `/api/auth/callback`,
  Notebooks blue button) - device-flow tokens are rejected by the OneNote
  workload for personal accounts; the browser flow yields working tokens.
- `GET /api/auth/debug` (client suffix, authority, scopes, token shape/age,
  JWT claims - no secrets) + auth events in the activity log + real MSAL
  error text surfaced in UI.
- `GET /api/llm/providers|models|onboarding`, `POST /api/llm/chat` proxy;
  Skills page; `onenote_triage` prompt; Zustand `store/llm.ts`.
- `docs/ARCHITECTURE.md` (components, auth chain, scope recipe, Graph
  quirks); `docs/AUTH_INVESTIGATION.md` (401-odyssey record + resolution).

### Changed (auth - the winning recipe)
- Scopes: fully-qualified base form
  (`https://graph.microsoft.com/Notes.Read|Notes.ReadWrite|User.Read`) -
  bare `.All` scopes minted OneNote-rejected tokens for personal accounts.
- Multi-tenant personal-capable app + `/common` authority (personal-only +
  `/consumers` also minted rejects); `ONENOTE_CLIENT_ID`/`ONENOTE_AUTHORITY`/
  `ONENOTE_REDIRECT_URI` env (repo-root `.env` loaded at startup).
- Silent-refresh-first load order + MSAL cache (`.msal-token-cache.bin`,
  gitignored): hourly expiry and backend restarts self-heal, no clicks.
  Tokens older than ~50 min proactively refresh (memory short-circuit was
  serving expired tokens forever).
- Sign-in vocabulary unified ("Sign in" everywhere); New-page button
  disabled + dimmed until signed in.

### Fixed
- Launcher `UvicornTarget :app` regression (500s) - restored `:http_app`.
- Cached Graph client surviving re-auth (eternal 401s); MSAL deprecated-API
  crash in callback ("Invalid parameter type"); reserved-scope 500 in
  `/api/auth/login` (MSAL injects `offline_access` itself).
- `get_page` stuffed metadata JSON into content - now fetches `.../content`.
- Search: TOC-walk title match (collection queries refused with 20266 on
  section-heavy accounts); results carry notebook/section; UI has notebook
  filter, sort, 25/page pagination, CSV export.
- Big-notebook timeouts: parallel section fetch (4-at-a-time), 30s Graph
  client timeout, partial TOC with warning count, longer UI budgets.
- Page viewer anchors absolute OneNote layout (was escaping left).
- New-page dialog takes plain text (paragraphs from blank lines).
- Status/Tools un-mocked (live endpoints); Tauri `/api` base; Logging
  double-prefix; Chat via backend proxy; dead Settings buttons wired/removed.
- Frozen exe `jaraco.text` startup crash (spec hiddenimports + BUILD_LOG).

### Docs
- `docs/AUTH_INVESTIGATION.md`: full 2026-09-24 401-odyssey record (evidence,
  killed theories, request IDs, ranked plan, PnP verdict) + resolution.

## [1.0.3] - 2026-09-24 (assfix)

### Fixed
- Launcher failure: worktree `fleet-start.config.ps1` had regressed
  `UvicornTarget` to the raw FastMCP `server:app` (every route 500'd);
  restored to `server:http_app`, `WebRoot` made relative. Verified
  backend+frontend 200 via the real `web_sota/start.ps1` path.
- Tauri desktop app called all APIs at the wrong base (`...:10907/status`
  instead of `.../api/status`); `API_BASE` now appends `/api` under Tauri.
- Logging page used a double `/api/api/logs*` prefix (404 in dev and Tauri).
- Status/Tools pages showed hardcoded mock data (ACTIVE/12/45MB, fictional
  `onenote_sync`); both now render live `/api/status` + `/api/capabilities`.
- Chat called Ollama directly from the browser; now goes through the backend
  proxy. Settings dead buttons (Test Connection, Save Parameters) wired/removed.
- Wrong callable names in `onenote_help` + tool examples (`save_access_token`,
  `list_notebooks`, ...); corrected to the real `onenote_*` names.
- CUA smoke config pointed at non-existent `/api/v1/system/info`; now
  `/api/status`, with real `nav_routes` for the sidebar walk.

### Added
- Backend LLM surface: `POST /api/llm/chat` proxy (Ollama + OpenAI-compatible
  LM Studio/vLLM), `GET /api/llm/providers`, `/api/llm/models`,
  `/api/llm/onboarding`. Chat + Settings share a Zustand `store/llm.ts`.
- Skills page (`/skills`) backed by `/api/skills`; sidebar + App routes.
- `@app.prompt()` `onenote_triage` guided-triage prompt.
- `renovate.json`, `.agents/skills/` session-context skill.

### Changed
- Ruff: `T20` enforced, `S110`/`S112` un-ignored (with scoped per-file-ignores
  for CLI/demo/test/CUA scripts); `ruff check .` + format now fully green.
- Justfile lone `Set-Location` lines joined (Windows per-line shell pitfall).
- Root `start.ps1` collapsed to a thin delegate of `web_sota/start.ps1`.

## [1.0.1] - 2026-08-01 (assfix follow-up)

### Fixed
- Settings page LLM section called non-existent `/api/llm/providers` and fell back
  to a hardcoded `llama3.2:3b` mock; rewired to the real `/api/llm/discover` with a
  graceful "no local LLM detected" state and no fake model data.
- Hardcoded/hallucinated ports in the frontend: `settings.tsx` (`107xx` placeholder),
  `help.tsx` (10894/10895), `apps.tsx` (static catalog with wrong ports). Apps Hub now
  fetches the backend `/api/fleet/apps` registry endpoint.
- Tauri NSIS production bug: `lib/api.ts` + `dashboard.tsx` used relative `/api`, which
  works under the Vite proxy but fails in the built WebView. API_BASE now resolves to
  `http://127.0.0.1:10907` inside Tauri.
- pyright gate: `Response` return in `/api/logs/export` (typed ignore with code);
  pyright added to dev deps and as a blocking CI step.
- `print()` in non-test code converted to `logger` calls; phantom `fastapi` dependency
  removed (FastMCP custom routes are Starlette-based).
- justfile mojibake box-drawing comments replaced with ASCII; README badges refreshed
  (Python 3.12+, FastMCP 3.4).

### Added
- `docs/`: CONFIGURATION, DEVELOPMENT, TOOLS, TROUBLESHOOTING, ONBOARDING.
- Tool annotations (`READ_ONLY`/`MUTATING`/DESTRUCTIVE) on all 13 tools.
- `show_notebooks_card` — Prefab UI in-chat card (13th tool).
- `skills/onenote/SKILL.md` + `skill://onenote` MCP resource + `GET /api/skills/{name}`.
- Chat page is now skill-first: loads the skill content on mount and composes it with
  the personality prompt.
- `/api/llm/discover` probes LM Studio (:1234) and vLLM (:8000) in addition to Ollama,
  returning per-provider model lists.
- Dashboard listens for the Tauri `backend-status` event and adds a Restart Backend
  button when the backend is offline.
- `backend.rs`: multi-layer port kill (Stop-Process -> taskkill -> UAC -> 240s poll)
  and a TCP health-check loop that emits `backend-status`.
- `data-testid` on settings/status/tools/help/apps/logging pages; contrast fixes
  (`text-slate-400/500` -> `slate-300`, `text-xs` -> `text-sm`).

## [1.0.0] - 2026-08-01

### Fixed
- ASGI crash (`TypeError: 'FastMCP' object is not callable`): uvicorn target now
  `onenote_mcp.server:http_app` (CORS-wrapped `app.http_app()`), fixed in
  `fleet-start.config.ps1`, `transport.py` (uvicorn.Server instead of `run_http_async`),
  and `run_server.py` (CORS on the FastAPI shell).
- Critical packaging leak: `tauri.conf.json` + `native/build.ps1` bundled the real `.env`;
  now bundle `.env.example` template only.
- Tracked junk removed from git: `*.pyc` and `*.bak` dross (41 files untracked), patterns
  added to `.gitignore`.

### Added
- REST surface: `/api/status`, `/api/capabilities`, `/api/v1/diagnostics`, `/api/skills`,
  `/api/llm/discover`, `/api/shutdown`.
- MCP tools: `onenote_help`, `shutdown_server`; all tools renamed to verb-led `onenote_*`
  snake_case with SOTA docstrings (`## Return Format`, `## Examples`, `Annotated`+`Field`).
- `.env.example`, `llms.txt`, `llms-full.txt`, `CLAUDE.md`, session-context injection
  (`.claude-plugin`, `.cursorrules` update, `.windsurfrules`, Copilot instructions,
  OpenCode skill).
- Webapp: real backend-backed dashboard (live KPIs, backoff polling, `data-testid`),
  `useZoom` hook (Ctrl+Scroll zoom + Ctrl+0 reset, `tauri-zoom` persistence),
  `@tauri-apps/api` dependency.
- justfile: `serve`, `test`, `fmt`, `e2e`, `build-native`, `gates-green` recipes.
- Coverage threshold in pytest config; Playwright e2e scaffold.

### Changed
- `glama.json` refreshed (FastMCP 3.4+, HTTP+stdio transport, 12 tools).
- `start.ps1` clears zombie ports and polls backend readiness.

## [0.x] - 2026-07

- Webapp notebooks browser, activity log API, non-blocking device-code auth UI (2026-07-31)
- Inline CI (Windows, Node 22) replacing reusable workflow (2026-07-31)
