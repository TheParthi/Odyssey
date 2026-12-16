# Planted bug: slow traces are ranked fastest first.
"""sd-144 Tail sampling: keep all errors, then slow traces (slowest first), then a hash-sampled share of the rest, up to a limit."""
import math


def _fnv1a(s):
    # FNV-1a over UTF-16 code units, as JavaScript's charCodeAt sees the string.
    data = s.encode("utf-16-le")
    h = 0x811C9DC5
    for i in range(0, len(data), 2):
        h ^= data[i] | (data[i + 1] << 8)
        h = (h * 0x01000193) & 0xFFFFFFFF
    return h


def solve(input):
    percent, limit, slow_ms = input["percent"], input["limit"], input["slowMs"]
    if not 0 <= percent <= 100 or limit < 0:
        raise ValueError("percent must be 0–100 and limit non-negative")
    traces = input["traces"]
    errors = sorted((t for t in traces if t["error"]), key=lambda t: t["id"])
    slow = sorted((t for t in traces if not t["error"] and t["ms"] >= slow_ms), key=lambda t: (t["ms"], t["id"]))
    sampled = sorted((t for t in traces if not t["error"] and t["ms"] < slow_ms and _fnv1a(t["id"]) % 100 < percent), key=lambda t: t["id"])
    ranked = [f"{t['id']} (error)" for t in errors] + [f"{t['id']} (slow)" for t in slow] + [f"{t['id']} (sampled)" for t in sampled]
    return ranked[: math.floor(limit)]
