#!/usr/bin/env python3
import argparse
import re
import sys

CONTRAST_PATTERN = re.compile(r"^#[0-9a-fA-F]{6}$")
PALETTE = {
    "sky-tint": "#8ecae6",
    "action-blue": "#219ebc",
    "ink": "#023047",
    "gold": "#ffb703",
    "orange": "#fb8500",
    "white": "#ffffff",
    "surface": "#f8fbfc",
}


def normalize_hex(value):
    """Normalize a six-digit hex color for deterministic comparison."""
    if not CONTRAST_PATTERN.match(value):
        raise ValueError(f"Invalid hex color '{value}'. Expected format like #023047.")
    return value.lower()


def channel_to_linear(channel):
    """Convert an sRGB channel value to linear light."""
    value = channel / 255
    if value <= 0.03928:
        return value / 12.92
    return ((value + 0.055) / 1.055) ** 2.4


def relative_luminance(hex_color):
    """Calculate WCAG relative luminance for a hex color."""
    color = normalize_hex(hex_color)
    red = channel_to_linear(int(color[1:3], 16))
    green = channel_to_linear(int(color[3:5], 16))
    blue = channel_to_linear(int(color[5:7], 16))
    return 0.2126 * red + 0.7152 * green + 0.0722 * blue


def contrast_ratio(foreground, background):
    """Calculate the WCAG contrast ratio for two hex colors."""
    foreground_luminance = relative_luminance(foreground)
    background_luminance = relative_luminance(background)
    lighter = max(foreground_luminance, background_luminance)
    darker = min(foreground_luminance, background_luminance)
    return (lighter + 0.05) / (darker + 0.05)


def format_result(foreground, background):
    """Format a human-readable contrast result."""
    ratio = contrast_ratio(foreground, background)
    normal_text = "PASS" if ratio >= 4.5 else "FAIL"
    large_text = "PASS" if ratio >= 3 else "FAIL"
    non_text = "PASS" if ratio >= 3 else "FAIL"
    return (
        f"{normalize_hex(foreground)} on {normalize_hex(background)}: {ratio:.2f}:1 "
        f"(normal text {normal_text}, large text {large_text}, non-text UI {non_text})"
    )


def print_palette_audit():
    """Print common palette pairings that agents should know before styling UI."""
    pairs = [
        ("ink", "white"),
        ("ink", "surface"),
        ("ink", "sky-tint"),
        ("ink", "gold"),
        ("ink", "orange"),
        ("white", "ink"),
        ("white", "action-blue"),
        ("white", "orange"),
        ("white", "gold"),
        ("white", "sky-tint"),
        ("action-blue", "white"),
        ("action-blue", "surface"),
    ]
    for foreground_name, background_name in pairs:
        foreground = PALETTE[foreground_name]
        background = PALETTE[background_name]
        print(f"{foreground_name} {format_result(foreground, background)}")


def parse_args(argv):
    """Parse command-line arguments for contrast checks."""
    parser = argparse.ArgumentParser(description="Check WCAG contrast for frontend-design colors.")
    parser.add_argument("--foreground", help="Foreground hex color, such as #023047.")
    parser.add_argument("--background", help="Background hex color, such as #ffffff.")
    parser.add_argument("--palette-audit", action="store_true", help="Print common palette contrast pairs.")
    return parser.parse_args(argv)


def main(argv):
    """Run the contrast checker CLI."""
    args = parse_args(argv)
    try:
        if args.palette_audit:
            print_palette_audit()
            return 0
        if not args.foreground or not args.background:
            print("ERROR: Provide --foreground and --background, or use --palette-audit.", file=sys.stderr)
            return 2
        print(format_result(args.foreground, args.background))
        return 0
    except ValueError as error:
        print(f"ERROR: {error}", file=sys.stderr)
        return 2


if __name__ == "__main__":
    sys.exit(main(sys.argv[1:]))
