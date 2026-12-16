from typing import List


def solve(s: str) -> List[List[str]]:
    out = []
    n = len(s)
    limit = 1 if n == 0 else 1 << (n - 1)
    for mask in range(limit):
        parts = []
        start = 0
        for k in range(1, n + 1):
            if k < n and not (mask >> (k - 1)) & 1:
                continue
            parts.append(s[start:k])
            start = k
        if all(p == p[::-1] for p in parts):
            out.append(parts)
    return out
