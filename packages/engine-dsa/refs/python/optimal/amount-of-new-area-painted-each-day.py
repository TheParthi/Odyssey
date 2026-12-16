import sys
from typing import List

sys.setrecursionlimit(10000)


def solve(paint: List[List[int]]) -> List[int]:
    width = 1
    for s in paint:
        width = max(width, s[1])
    cnt = [0] * (4 * width)

    def go(node, lo, hi, a, b):
        if b < lo or hi < a or cnt[node] == hi - lo + 1:
            return 0
        if a <= lo and hi <= b:
            add = hi - lo + 1 - cnt[node]
            cnt[node] = hi - lo + 1
            return add
        mid = (lo + hi) // 2
        got = go(2 * node, lo, mid, a, b) + go(2 * node + 1, mid + 1, hi, a, b)
        cnt[node] = cnt[2 * node] + cnt[2 * node + 1]
        return got

    return [go(1, 0, width - 1, s, e - 1) for s, e in paint]
