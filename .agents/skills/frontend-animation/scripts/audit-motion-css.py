#!/usr/bin/env python3
"""Audit CSS animation and transition declarations for React app motion guardrails."""

from __future__ import annotations

import argparse
import re
import sys
from pathlib import Path

TRANSITION_ALL_PATTERN = re.compile(r"transition(?:-property)?\s*:\s*all\b", re.IGNORECASE)
ANIMATED_LAYOUT_PROPERTY_PATTERN = re.compile(
    r"(?:transition|transition-property|animation|@keyframes)[^{;]*(?:width|height|top|right|bottom|left|margin|padding|box-shadow|filter)",
    re.IGNORECASE,
)
DURATION_PATTERN = re.compile(r"(?:transition-duration|animation-duration|transition|animation)\s*:\s*([^;]+);", re.IGNORECASE)
REDUCED_MOTION_PATTERN = re.compile(r"prefers-reduced-motion\s*:\s*reduce", re.IGNORECASE)
TIME_PATTERN = re.compile(r"(?P<value>\d*\.?\d+)(?P<unit>ms|s)\b", re.IGNORECASE)


def read_css(path: Path) -> str:
    """Read CSS from disk and fail with a clear diagnostic when the file is missing."""
    try:
        return path.read_text(encoding="utf-8")
    except FileNotFoundError:
        print(f"ERROR: CSS file not found: {path}", file=sys.stderr)
        raise SystemExit(2)


def line_number(text: str, index: int) -> int:
    """Return the one-based line number for a character offset."""
    return text.count("\n", 0, index) + 1


def to_milliseconds(value: str, unit: str) -> float:
    """Convert a CSS time token to milliseconds."""
    amount = float(value)
    if unit.lower() == "s":
        return amount * 1000
    return amount


def extract_durations(value: str) -> list[float]:
    """Extract every CSS time value from a declaration value as milliseconds."""
    durations: list[float] = []
    for match in TIME_PATTERN.finditer(value):
        durations.append(to_milliseconds(match.group("value"), match.group("unit")))
    return durations


def audit_css(css: str) -> tuple[list[str], list[str]]:
    """Return blocking failures and advisory warnings for CSS motion declarations."""
    failures: list[str] = []
    warnings: list[str] = []

    for match in TRANSITION_ALL_PATTERN.finditer(css):
        failures.append(f"line {line_number(css, match.start())}: replace transition: all with explicit properties")

    for match in ANIMATED_LAYOUT_PROPERTY_PATTERN.finditer(css):
        warnings.append(
            f"line {line_number(css, match.start())}: verify layout or paint-heavy animation is measured and justified"
        )

    for match in DURATION_PATTERN.finditer(css):
        durations = extract_durations(match.group(1))
        for duration in durations:
            if duration > 500:
                warnings.append(
                    f"line {line_number(css, match.start())}: {duration:g}ms duration is long for app UI motion"
                )

    if ("transition" in css or "animation" in css or "@keyframes" in css) and not REDUCED_MOTION_PATTERN.search(css):
        failures.append("CSS defines motion but no @media (prefers-reduced-motion: reduce) fallback was found")

    return failures, warnings


def parse_args() -> argparse.Namespace:
    """Parse command-line arguments for the CSS motion audit."""
    parser = argparse.ArgumentParser(description="Audit CSS animation and transition guardrails.")
    parser.add_argument("--css", required=True, help="Path to the CSS file to audit.")
    return parser.parse_args()


def main() -> int:
    """Run the CSS motion audit and print actionable diagnostics."""
    args = parse_args()
    css = read_css(Path(args.css))
    failures, warnings = audit_css(css)

    for warning in warnings:
        print(f"WARNING: {warning}")
    if failures:
        for failure in failures:
            print(f"ERROR: {failure}", file=sys.stderr)
        return 1

    print("SUCCESS: CSS passes frontend-animation motion checks.")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
