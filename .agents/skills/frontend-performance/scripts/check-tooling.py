import argparse
import json
import sys
from pathlib import Path


def load_json(path: Path) -> dict:
    """Load a JSON file and return its decoded object."""
    with path.open("r", encoding="utf-8") as handle:
        return json.load(handle)


def require_package_script(package_json: dict, script_name: str, label: str, errors: list[str]) -> None:
    """Record an error when a package.json script is missing."""
    scripts = package_json.get("scripts", {})

    if script_name not in scripts:
        errors.append(f"{label} is missing script '{script_name}'.")


def require_file(root: Path, relative_path: str, errors: list[str]) -> None:
    """Record an error when a required repository file is missing."""
    if not (root / relative_path).exists():
        errors.append(f"Missing required file: {relative_path}")


def check_tooling(root: Path) -> list[str]:
    """Return all frontend performance-tooling problems found in the repository."""
    errors: list[str] = []
    root_package = load_json(root / "package.json")
    frontend_package = load_json(root / "apps/frontend/package.json")

    require_package_script(root_package, "test:performance", "root package.json", errors)
    require_package_script(root_package, "e2e:performance", "root package.json", errors)
    require_package_script(frontend_package, "test:performance", "apps/frontend/package.json", errors)
    require_file(root, "apps/frontend/src/test/performance.ts", errors)
    require_file(root, "apps/frontend/src/test/performance-matchers.ts", errors)
    require_file(root, "apps/frontend/src/test/performance.test.ts", errors)
    require_file(root, "e2e/performance.spec.ts", errors)

    return errors


def main() -> int:
    """Run the frontend performance tooling check."""
    parser = argparse.ArgumentParser(description="Validate frontend performance testing tooling.")
    parser.add_argument("--root", required=True, help="Repository root path.")
    args = parser.parse_args()

    root = Path(args.root).resolve()
    errors = check_tooling(root)

    if errors:
        print("\n".join(errors), file=sys.stderr)
        return 1

    print("SUCCESS: Frontend performance testing tooling is present.")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
