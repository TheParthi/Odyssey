from typing import List


def solve(prices: List[int], profits: List[int]) -> int:
    n = len(prices)
    srt = sorted(set(prices))
    m = len(srt)
    rank = {p: t + 1 for t, p in enumerate(srt)}
    left = [0] * (m + 1)
    right = [0] * (m + 1)
    best_left = [0] * n
    best = -1
    for i in range(n):
        r = rank[prices[i]]
        top = 0
        k = r - 1
        while k > 0:
            top = max(top, left[k])
            k -= k & -k
        best_left[i] = top
        k = r
        while k <= m:
            left[k] = max(left[k], profits[i])
            k += k & -k
    for i in range(n - 1, -1, -1):
        r = m + 1 - rank[prices[i]]
        top = 0
        k = r - 1
        while k > 0:
            top = max(top, right[k])
            k -= k & -k
        if best_left[i] > 0 and top > 0:
            best = max(best, best_left[i] + profits[i] + top)
        k = r
        while k <= m:
            right[k] = max(right[k], profits[i])
            k += k & -k
    return best
