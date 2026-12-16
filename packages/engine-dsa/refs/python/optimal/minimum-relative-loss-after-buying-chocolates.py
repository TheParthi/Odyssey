from bisect import bisect_right
from typing import List


def solve(prices: List[int], queries: List[List[int]]) -> List[int]:
    a = sorted(prices)
    n = len(a)
    pre = [0]
    for v in a:
        pre.append(pre[-1] + v)

    def cost(frm, to, k, c):
        split = min(max(c, frm), to)
        return pre[split] - pre[frm] + 2 * k * (to - split) - (pre[to] - pre[split])

    out = []
    for k, m in queries:
        w = n - m
        lo, hi = 0, m
        while lo < hi:
            mid = (lo + hi) // 2
            if k - a[mid] > a[mid + w] - k:
                lo = mid + 1
            else:
                hi = mid
        start = lo
        c = bisect_right(a, k)
        out.append(cost(0, start, k, c) + cost(start + w, n, k, c))
    return out
