from typing import Any, List, Optional

def solve(stones: List[int], k: int) -> int:
    n = len(stones)
    if (n - 1) % (k - 1) != 0:
        return -1
    pre = [0]
    for x in stones:
        pre.append(pre[-1] + x)
    inf = float('inf')

    def cost(i, j, piles):
        if i == j:
            return 0 if piles == 1 else inf
        if piles == 1:
            return cost(i, j, k) + pre[j + 1] - pre[i]
        best = inf
        for m in range(i, j):
            best = min(best, cost(i, m, 1) + cost(m + 1, j, piles - 1))
        return best

    return cost(0, n - 1, 1)
