from typing import List


def solve(edges: List[List[int]]) -> int:
    n = len(edges)
    best = 0
    for mask in range(1 << (n - 1)):
        used = [False] * n
        ok = True
        sum_ = 0
        e = 1
        while e < n and ok:
            if (mask >> (e - 1)) & 1 == 1:
                if used[e] or used[edges[e][0]]:
                    ok = False
                used[e] = True
                used[edges[e][0]] = True
                sum_ += edges[e][1]
            e += 1
        if ok and sum_ > best:
            best = sum_
    return best
