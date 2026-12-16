from typing import List


def solve(price: List[int], queries: List[List[int]]) -> List[int]:
    n = len(price)
    INF = float('inf')
    left = [INF] * (2 * n)
    right = [INF] * (2 * n)

    def update(i, v):
        at = i + n
        left[at] = v - i
        right[at] = v + i
        while at > 1:
            at >>= 1
            left[at] = min(left[2 * at], left[2 * at + 1])
            right[at] = min(right[2 * at], right[2 * at + 1])

    def lowest(tree, lo, hi):
        best = INF
        l, r = lo + n, hi + n + 1
        while l < r:
            if l & 1:
                best = min(best, tree[l]); l += 1
            if r & 1:
                r -= 1; best = min(best, tree[r])
            l >>= 1; r >>= 1
        return best

    for i in range(n):
        update(i, price[i])
    out = []
    for q in queries:
        if q[0] == 1:
            update(q[1] - 1, q[2])
        else:
            k = q[1] - 1
            out.append(min(lowest(left, 0, k) + k, lowest(right, k, n - 1) - k))
    return out
