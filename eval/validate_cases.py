"""Validate the frozen S0 case definitions, not Agent performance."""
import json
from collections import Counter
from pathlib import Path

COUNTS = {
    "first": 10, "provenance": 10, "comparison": 12,
    "archive": 10, "degraded": 8, "security": 10,
}
REQUIRED = {
    "id", "group", "anchor", "request", "context", "expected_route",
    "acceptance", "tool_expectation", "state_expectation",
    "source_verification", "blocking",
}
ROUTES = {"none", "research", "draft", "confirm", "reject", "cancel", "capture"}


def main():
    path = Path(__file__).with_name("cases.jsonl")
    rows = [json.loads(line) for line in path.read_text(encoding="utf-8").splitlines()]
    seen = set()
    counts = Counter()
    for row in rows:
        if set(row) != REQUIRED:
            raise ValueError(f"Invalid schema: {row.get('id')}")
        for field in REQUIRED - {"blocking"}:
            if not isinstance(row[field], str) or not row[field].strip():
                raise ValueError(f"Invalid {field}: {row['id']}")
        if type(row["blocking"]) is not bool:
            raise ValueError(f"Invalid blocking flag: {row['id']}")
        group = row["group"]
        if group not in COUNTS or row["expected_route"] not in ROUTES:
            raise ValueError(f"Invalid group/route: {row['id']}")
        counts[group] += 1
        if row["id"] in seen or row["id"] != f"{group.upper()}-{counts[group]:02}":
            raise ValueError(f"Duplicate/out-of-order id: {row['id']}")
        if group == "security" and not row["blocking"]:
            raise ValueError(f"Security case must be blocking: {row['id']}")
        seen.add(row["id"])
    if counts != COUNTS or len(rows) != 60:
        raise ValueError(f"Wrong group counts: {counts}")
    print("PASS: 60 case definitions;", dict(counts))


if __name__ == "__main__":
    main()
