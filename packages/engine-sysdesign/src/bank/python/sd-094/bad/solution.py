# Planted bug: rows with the same commit time are not ordered by id.
"""sd-094 Outbox relay: pick pending rows, oldest commit first, ties by id, at most limit."""


def _is_whole(v):
    return not isinstance(v, bool) and (isinstance(v, int) or (isinstance(v, float) and v.is_integer()))


def solve(input):
    limit = input["limit"]
    if not _is_whole(limit) or limit < 1:
        raise ValueError("limit must be a whole number ≥ 1")
    pending = [r for r in input["rows"] if r["status"] == "pending"]
    ordered = sorted(pending, key=lambda r: r["at"])
    return [r["id"] for r in ordered[: int(limit)]]
