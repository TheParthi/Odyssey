# Planted bug: overlapping children are summed instead of merged, so shared time is subtracted twice.
"""sd-146 Span exclusive (self) time: duration minus the union of its children's intervals, clipped to the span."""
import math


def solve(input):
    spans = input["spans"]
    for s in spans:
        if s["end"] < s["start"]:
            raise ValueError(f"Span {s['name']} ends before it starts")
    out = []
    for s in spans:
        kids = [(max(c["start"], s["start"]), min(c["end"], s["end"])) for c in spans if c["parent"] == s["id"]]
        kids = sorted(((a, b) for a, b in kids if b > a), key=lambda k: k[0])
        covered = 0
        cur_start = cur_end = -math.inf
        for a, b in kids:
            if a > cur_end:
                if cur_end > cur_start:
                    covered += cur_end - cur_start
                cur_start, cur_end = a, b
            else:
                covered += cur_end - cur_start
                cur_start, cur_end = a, b
        if cur_end > cur_start:
            covered += cur_end - cur_start
        out.append([s["name"], s["end"] - s["start"] - covered])
    return out
