# Agentic Frontend Engineering

This is a workshop repository for agentic frontend engineering. The sample product is a collaborative note-taking and TODO list app used to practice building frontend features with agent assistance.

## Repository Organization

- This repo uses pnpm workspaces.
- `apps/` contains runnable applications.
- `libs/` contains shared code that can be reused across applications.
- Keep application-specific behavior inside the owning app. Move code into `libs/` only when there is a clear shared contract and an actual second consumer.
- Do not change `apps/api` or `libs/domain` unless strictly directed to do so.

## Development Standards

- Prefer pure, functional code. Keep transformations deterministic and easy to test.
- Use strong TypeScript types. Encode domain states with types instead of loose primitives or comments.
- Write doc blocks for every function, including exported functions, local helpers, component helpers, and test utilities.
- Keep implementations DRY with minimal duplication, but do not create abstractions before a repeated pattern and stable contract are clear.
- Avoid hasty abstractions. Favor straightforward code until the shape of the problem is proven by usage.

## Agent Skills

- `.agents/skills` is the canonical checked-in skill source for this repository.
- Claude-compatible skill paths should point to `.agents/skills` using relative symlinks.
- OpenCode-compatible skill paths should point to `.agents/skills` using relative symlinks.
- OpenCode users should read the same project guidance from `AGENTS.md`; `.opencode/AGENTS.md` exists as a relative symlink for tools that look under `.opencode`.
- Do not duplicate skill directories across tool-specific folders; update the canonical copy instead.
