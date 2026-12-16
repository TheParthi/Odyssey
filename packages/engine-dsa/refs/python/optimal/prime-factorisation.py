from typing import List


def solve(queries: List[int]) -> List[List[int]]:
    mx = max(queries) if queries else 0
    spf = [0] * (mx + 1)
    for p in range(2, mx + 1):
        if spf[p] != 0:
            continue
        for m in range(p, mx + 1, p):
            if spf[m] == 0:
                spf[m] = p
    out = []
    for q in queries:
        f = []
        x = q
        while x > 1:
            f.append(spf[x])
            x //= spf[x]
        out.append(f)
    return out
