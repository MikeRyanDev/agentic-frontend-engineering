#!/usr/bin/env python3
"""Audit CSS for minimal app UI design guardrails."""

from __future__ import annotations

import argparse
import re
import sys
from pathlib import Path

RADIUS_PATTERN = re.compile(r"border-radius\s*:\s*([^;]+);")
BOX_SHADOW_PATTERN = re.compile(r"box-shadow\s*:\s*([^;]+);")
TEXT_SHADOW_PATTERN = re.compile(r"text-shadow\s*:\s*([^;]+);")
BORDER_PATTERN = re.compile(r"(?<!-)border(?:-[a-z-]+)?\s*:")
BACKGROUND_PATTERN = re.compile(r"background(?:-color)?\s*:")


def read_css(path: Path) -> str:
    """Read a CSS file and fail with a useful message when unavailable."""
    try:
        return path.read_text(encoding="utf-8")
    except FileNotFoundError:
        print(f"ERROR: CSS file not found: {path}", file=sys.stderr)
        raise SystemExit(2)


def line_number(text: str, index: int) -> int:
    """Return the one-based line number for a character offset."""
    return text.count("\n", 0, index) + 1


def audit_css(css: str) -> tuple[list[str], list[str]]:
    """Return blocking failures and advisory warnings for CSS minimalism."""
    failures: list[str] = []
    warnings: list[str] = []

    for match in RADIUS_PATTERN.finditer(css):
        value = match.group(1).strip()
        if value != "2px":
            failures.append(f"line {line_number(css, match.start())}: border-radius should be 2px, found {value}")

    for match in TEXT_SHADOW_PATTERN.finditer(css):
        value = match.group(1).strip()
        if value != "none":
            failures.append(f"line {line_number(css, match.start())}: text-shadow is not allowed in app UI")

    for match in BOX_SHADOW_PATTERN.finditer(css):
        value = match.group(1).strip()
        if value != "none":
            failures.append(
                f"line {line_number(css, match.start())}: box-shadow needs an overlay-only exception, found {value}"
            )

    border_count = len(BORDER_PATTERN.findall(css))
    background_count = len(BACKGROUND_PATTERN.findall(css))
    if border_count > 18:
        warnings.append(f"CSS has {border_count} border declarations; verify surfaces are necessary.")
    if background_count > 24:
        warnings.append(f"CSS has {background_count} background declarations; verify surfaces are necessary.")

    return failures, warnings


def parse_args() -> argparse.Namespace:
    """Parse command-line arguments for the CSS audit."""
    parser = argparse.ArgumentParser(description="Audit CSS for frontend-design minimalism rules.")
    parser.add_argument("--css", required=True, help="Path to the CSS file to audit.")
    return parser.parse_args()


def main() -> int:
    """Run the CSS visual-minimalism audit."""
    args = parse_args()
    css_path = Path(args.css)
    css = read_css(css_path)
    failures, warnings = audit_css(css)

    for warning in warnings:
        print(f"WARNING: {warning}")
    if failures:
        for failure in failures:
            print(f"ERROR: {failure}", file=sys.stderr)
        return 1

    print("SUCCESS: CSS passes frontend-design minimalism checks.")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
