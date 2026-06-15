import argparse
import sys
from pathlib import Path


REQUIRED_HEADINGS = [
    "## Question",
    "## Executive Summary",
    "## Repository Evidence",
    "## Online Evidence",
    "## Synthesis",
    "## Risks And Gaps",
    "## Validation",
]


def parse_args():
    """Parse command-line arguments for report validation."""
    parser = argparse.ArgumentParser(description="Validate required research report sections.")
    parser.add_argument("--file", required=True, help="Path to the draft research report.")
    return parser.parse_args()


def read_report(path):
    """Read the report content from disk or exit with a clear error."""
    report_path = Path(path)
    if not report_path.exists():
        print(f"ERROR: Report file does not exist: {report_path}", file=sys.stderr)
        sys.exit(1)
    return report_path.read_text(encoding="utf-8")


def find_missing_headings(content):
    """Return required headings that are absent from the report content."""
    return [heading for heading in REQUIRED_HEADINGS if heading not in content]


def main():
    """Validate the report shape and print actionable results."""
    args = parse_args()
    content = read_report(args.file)
    missing_headings = find_missing_headings(content)

    if missing_headings:
        print("ERROR: Missing required report headings:", file=sys.stderr)
        for heading in missing_headings:
            print(f"- {heading}", file=sys.stderr)
        sys.exit(1)

    print("SUCCESS: Research report contains all required headings.")
    sys.exit(0)


if __name__ == "__main__":
    main()
