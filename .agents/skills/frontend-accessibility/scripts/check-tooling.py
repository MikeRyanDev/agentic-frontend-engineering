import argparse
import json
import sys
from pathlib import Path
from typing import Iterable


def load_json(path: Path) -> dict[str, object]:
    """Load a JSON file from disk."""
    with path.open("r", encoding="utf-8") as handle:
        return json.load(handle)


def collect_dependency_names(package_json: dict[str, object]) -> set[str]:
    """Collect dependency and devDependency names from a package manifest."""
    dependency_names: set[str] = set()
    for key in ("dependencies", "devDependencies"):
        raw_dependencies = package_json.get(key, {})
        if isinstance(raw_dependencies, dict):
            dependency_names.update(str(name) for name in raw_dependencies)
    return dependency_names


def missing_values(expected_values: Iterable[str], actual_values: Iterable[str]) -> list[str]:
    """Return expected values that are absent from the actual values."""
    actual = set(actual_values)
    return [value for value in expected_values if value not in actual]


def validate_tooling(root: Path) -> list[str]:
    """Validate that the repository has the expected accessibility tooling."""
    root_package = load_json(root / "package.json")
    frontend_package = load_json(root / "apps/frontend/package.json")
    root_dependencies = collect_dependency_names(root_package)
    frontend_scripts = frontend_package.get("scripts", {})
    root_scripts = root_package.get("scripts", {})
    failures: list[str] = []

    required_dependencies = [
        "@axe-core/playwright",
        "@eslint/js",
        "axe-core",
        "eslint",
        "eslint-plugin-jsx-a11y",
        "jest-axe",
        "typescript-eslint",
    ]
    required_root_scripts = ["lint", "test:a11y", "e2e:a11y"]
    required_frontend_scripts = ["test:a11y"]
    required_files = [
        "eslint.config.js",
        "apps/frontend/src/test/setup.ts",
        "apps/frontend/src/App.a11y.test.tsx",
        "e2e/accessibility.spec.ts",
    ]

    missing_dependencies = missing_values(required_dependencies, root_dependencies)
    if missing_dependencies:
        failures.append(f"Missing root devDependencies: {', '.join(missing_dependencies)}")

    if isinstance(root_scripts, dict):
        missing_root_scripts = missing_values(required_root_scripts, root_scripts.keys())
    else:
        missing_root_scripts = required_root_scripts
    if missing_root_scripts:
        failures.append(f"Missing root scripts: {', '.join(missing_root_scripts)}")

    if isinstance(frontend_scripts, dict):
        missing_frontend_scripts = missing_values(required_frontend_scripts, frontend_scripts.keys())
    else:
        missing_frontend_scripts = required_frontend_scripts
    if missing_frontend_scripts:
        failures.append(f"Missing frontend scripts: {', '.join(missing_frontend_scripts)}")

    missing_files = [relative_path for relative_path in required_files if not (root / relative_path).exists()]
    if missing_files:
        failures.append(f"Missing expected files: {', '.join(missing_files)}")

    return failures


def parse_args() -> argparse.Namespace:
    """Parse command-line arguments."""
    parser = argparse.ArgumentParser(description="Validate frontend accessibility tooling.")
    parser.add_argument("--root", default=".", help="Path to the repository root.")
    return parser.parse_args()


def main() -> int:
    """Run the tooling validation command."""
    args = parse_args()
    root = Path(args.root).resolve()
    failures = validate_tooling(root)
    if failures:
        for failure in failures:
            print(failure, file=sys.stderr)
        return 1

    print("SUCCESS: Frontend accessibility tooling is configured.")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
