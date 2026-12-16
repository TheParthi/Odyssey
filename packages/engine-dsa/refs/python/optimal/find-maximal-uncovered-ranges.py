from typing import List


def solve(n: int, ranges: List[List[int]]) -> List[List[int]]:
    out = []
    last = -1
    for a, b in sorted(ranges, key=lambda r: r[0]):
        if a > last + 1:
            out.append([last + 1, a - 1])
        last = max(last, b)
    if last < n - 1:
        out.append([last + 1, n - 1])
    return out
