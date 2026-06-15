#!/usr/bin/env python3
"""Validate the repository baseline for the frontend-state-management skill."""

from __future__ import annotations

import argparse
import json
import sys
from pathlib import Path
from typing import Any


STATE_LIBRARY_NAMES = {
    "@reduxjs/toolkit",
    "jotai",
    "mobx",
    "nanostores",
    "recoil",
    "redux",
    "valtio",
    "xstate",
    "zustand",
}

ROUTER_LIBRARY_NAMES = {
    "@tanstack/react-router",
    "react-router",
    "react-router-dom",
}


def load_json(path: Path) -> dict[str, Any]:
    """Load a JSON object from disk and fail with context when it is invalid."""
    try:
        data = json.loads(path.read_text(encoding="utf-8"))
    except FileNotFoundError:
        print(f"ERROR: missing required file: {path}", file=sys.stderr)
        raise SystemExit(1)
    except json.JSONDecodeError as error:
        print(f"ERROR: invalid JSON in {path}: {error}", file=sys.stderr)
        raise SystemExit(1)

    if not isinstance(data, dict):
        print(f"ERROR: expected a JSON object in {path}", file=sys.stderr)
        raise SystemExit(1)

    return data


def package_dependencies(package_json: dict[str, Any]) -> dict[str, str]:
    """Return merged runtime and development dependencies from a package manifest."""
    dependencies: dict[str, str] = {}
    for key in ("dependencies", "devDependencies", "peerDependencies"):
        value = package_json.get(key, {})
        if isinstance(value, dict):
            dependencies.update({str(name): str(version) for name, version in value.items()})
    return dependencies


def validate_root_scripts(root_package: dict[str, Any]) -> list[str]:
    """Return missing root scripts needed for state-management validation."""
    scripts = root_package.get("scripts", {})
    if not isinstance(scripts, dict):
        return ["test", "test:unit", "test:integration", "typecheck"]

    required_scripts = ("test", "test:unit", "test:integration", "typecheck")
    return [script for script in required_scripts if script not in scripts]


def validate_frontend_dependencies(frontend_package: dict[str, Any]) -> tuple[list[str], list[str]]:
    """Return missing React dependencies and detected external state libraries."""
    dependencies = package_dependencies(frontend_package)
    missing_react = [name for name in ("react", "react-dom") if name not in dependencies]
    detected_state_libraries = sorted(STATE_LIBRARY_NAMES.intersection(dependencies))
    return missing_react, detected_state_libraries


def detect_dependencies(frontend_package: dict[str, Any], names: set[str]) -> list[str]:
    """Return sorted dependency names present in the frontend package manifest."""
    dependencies = package_dependencies(frontend_package)
    return sorted(names.intersection(dependencies))


def detect_lockfile_entries(root: Path, names: set[str]) -> list[str]:
    """Return sorted package names that appear in the pnpm lockfile text."""
    lockfile_path = root / "pnpm-lock.yaml"
    try:
        lockfile_text = lockfile_path.read_text(encoding="utf-8")
    except FileNotFoundError:
        return []

    return sorted(name for name in names if name in lockfile_text)


def main() -> int:
    """Run the repository baseline checks and print actionable output."""
    parser = argparse.ArgumentParser(description="Validate frontend state-management tooling.")
    parser.add_argument("--root", required=True, help="Repository root relative to the skill directory.")
    args = parser.parse_args()

    root = Path(args.root).resolve()
    root_package = load_json(root / "package.json")
    frontend_package = load_json(root / "apps" / "frontend" / "package.json")

    missing_scripts = validate_root_scripts(root_package)
    missing_react, detected_state_libraries = validate_frontend_dependencies(frontend_package)
    detected_router_libraries = detect_dependencies(frontend_package, ROUTER_LIBRARY_NAMES)
    detected_domain_dependency = detect_dependencies(frontend_package, {"@afe/domain"})
    lockfile_state_libraries = detect_lockfile_entries(root, STATE_LIBRARY_NAMES)

    failures = []
    if missing_scripts:
        failures.append(f"missing root scripts: {', '.join(missing_scripts)}")
    if missing_react:
        failures.append(f"missing frontend dependencies: {', '.join(missing_react)}")
    if detected_state_libraries:
        failures.append(f"external state libraries detected: {', '.join(detected_state_libraries)}")
    if lockfile_state_libraries:
        failures.append(f"external state libraries detected in lockfile: {', '.join(lockfile_state_libraries)}")

    if failures:
        for failure in failures:
            print(f"ERROR: {failure}", file=sys.stderr)
        return 1

    router_message = ", ".join(detected_router_libraries) if detected_router_libraries else "none detected"
    domain_message = ", ".join(detected_domain_dependency) if detected_domain_dependency else "not currently a frontend dependency"
    print("SUCCESS: frontend state-management baseline is compatible with React built-in state primitives.")
    print(f"INFO: frontend router libraries: {router_message}")
    print(f"INFO: frontend @afe/domain dependency: {domain_message}")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
