from typing import Any, List, Optional

def solve(s: str) -> int:
    n = len(s)
    if n > 26:
        return -1
    codes = [ord(ch) - 97 for ch in s]
    inf = float('inf')
    best = inf
    for c in range(26):
        xs = sorted((x - c + 26) % 26 for x in codes)
        row = [0] * 27
        for i in range(n):
            cand = [row[t] + abs(xs[i] - t) for t in range(26)]
            row = [inf] + [min(cand[:t + 1]) for t in range(26)]
        best = min(best, row[26])
    return best
