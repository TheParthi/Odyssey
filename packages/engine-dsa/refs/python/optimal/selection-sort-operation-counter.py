from typing import Any, List, Optional

def solve(arr: List[int]) -> List[int]:
    a = list(arr)
    n = len(a)
    comparisons = n * (n - 1) // 2

    def pick(x, y):
        if x == -1:
            return y
        if y == -1:
            return x
        if a[y] < a[x] or (a[y] == a[x] and y < x):
            return y
        return x

    tree = [-1] * (2 * n)
    for p in range(n):
        tree[n + p] = p
    for p in range(n - 1, 0, -1):
        tree[p] = pick(tree[2 * p], tree[2 * p + 1])

    def first_min(frm):
        best = -1
        l, r = frm + n, 2 * n
        while l < r:
            if l & 1:
                best = pick(best, tree[l])
                l += 1
            if r & 1:
                r -= 1
                best = pick(best, tree[r])
            l >>= 1
            r >>= 1
        return best

    def refresh(pos):
        p = (pos + n) >> 1
        while p >= 1:
            tree[p] = pick(tree[2 * p], tree[2 * p + 1])
            p >>= 1

    swaps = 0
    for i in range(n - 1):
        m = first_min(i)
        if m != i:
            a[i], a[m] = a[m], a[i]
            swaps += 1
            refresh(i)
            refresh(m)
    return [comparisons, swaps]
