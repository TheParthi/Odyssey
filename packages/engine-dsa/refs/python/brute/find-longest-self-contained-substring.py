from typing import Any, List, Optional

def solve(s: str) -> int:
    n = len(s)
    first = {}
    last = {}
    for i, c in enumerate(s):
        if c not in first:
            first[c] = i
        last[c] = i
    best = -1
    for i in range(n):
        for j in range(i, n):
            ok = j - i + 1 < n
            k = i
            while k <= j and ok:
                if first[s[k]] < i or last[s[k]] > j:
                    ok = False
                k += 1
            if ok and j - i + 1 > best:
                best = j - i + 1
    return best
