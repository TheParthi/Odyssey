from typing import List


def solve(forward: List[int], backward: List[int], queries: List[int]) -> int:
    n = len(forward)
    pf = [0] * (n + 1)
    pb = [0] * (n + 1)
    for i in range(n):
        pf[i + 1] = pf[i] + forward[i]
        pb[i + 1] = pb[i] + backward[i]
    total = at = 0
    for to in queries:
        ahead = pf[to] - pf[at]
        if at > to:
            ahead += pf[n]
        behind = pb[at + 1] - pb[to + 1]
        if at < to:
            behind += pb[n]
        total += min(ahead, behind)
        at = to
    return total
