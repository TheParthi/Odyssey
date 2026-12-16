from typing import List


def solve(books: List[List[int]]) -> List[bool]:
    events, overlaps, out = [], [], []
    for start, end in books:
        if any(max(s, start) < min(e, end) for s, e in overlaps):
            out.append(False)
            continue
        for s, e in events:
            lo, hi = max(s, start), min(e, end)
            if lo < hi:
                overlaps.append((lo, hi))
        events.append((start, end))
        out.append(True)
    return out
