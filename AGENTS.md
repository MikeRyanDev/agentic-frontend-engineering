# Agentic Frontend Engineering

This is a workshop repository for agentic frontend engineering. The sample product is a collaborative note-taking and TODO list app used to practice building frontend features with agent assistance.

## Repository Organization

- This repo uses pnpm workspaces.
- `apps/` contains runnable applications.
- `libs/` contains shared code that can be reused across applications.
- Keep application-specific behavior inside the owning app. Move code into `libs/` only when there is a clear shared contract and an actual second consumer.
- Do not change `apps/api` or `libs/domain` unless strictly directed to do so.

## React Frontend File Layout

- Organize medium-sized frontend work by route or feature first. Prefer `apps/frontend/src/routes/<route-name>/` for route screens and route-local components, hooks, helpers, styles, and tests.
- Put reusable app UI in `apps/frontend/src/components/` only after it is used by more than one route or feature.
- Put pure selectors, reducers, URL parsers and serializers, sorting/filtering rules, and read-model transforms in plain `.ts` modules with focused Vitest coverage.
- Co-locate Vitest tests with the module, route, hook, or component they cover. Use `e2e/` for browser-visible Playwright workflows rather than component internals.
- Avoid deep folder nesting. Add subfolders only when the feature has enough files to justify them, and keep imports readable.

## Development Standards

- Prefer pure, functional code. Keep transformations deterministic and easy to test.
- Use strong TypeScript types. Encode domain states with types instead of loose primitives or comments.
- Write doc blocks for every function, including exported functions, local helpers, component helpers, and test utilities.
- Keep implementations DRY with minimal duplication, but do not create abstractions before a repeated pattern and stable contract are clear.
- Avoid hasty abstractions. Favor straightforward code until the shape of the problem is proven by usage.

## Testing And Design

- Work red/green: first create or update a failing test that captures the intended behavior, then implement the smallest change that makes it pass.
- Unit tests use Vitest. Use them for pure functions, business rules, reducers, hooks, and other isolated behavior.
- Prefer focused tests near the changed behavior. Broaden coverage when a change touches shared logic, workspace contracts, or core user workflows.
- Tests should be flat and only use `test`. Avoid `describe` and `it`.
- Test bodies should be clearly organized into arrange/act/assert blocks using whitespace only.
- Use `frontend-design` for user-visible React UI work that changes hierarchy, spacing, palette, responsive layout, or interaction affordance.
- Run `python3 .agents/skills/frontend-design/scripts/check-visual-minimalism.py --css <changed-css-file>` for changed CSS files and address failures before handoff.

## Agent Skills

- `.agents/skills` is the canonical checked-in skill source for this repository.
- Claude-compatible skill paths should point to `.agents/skills` using relative symlinks.
- OpenCode-compatible skill paths should point to `.agents/skills` using relative symlinks.
- OpenCode users should read the same project guidance from `AGENTS.md`; `.opencode/AGENTS.md` exists as a relative symlink for tools that look under `.opencode`.
- Do not duplicate skill directories across tool-specific folders; update the canonical copy instead.
