from typing import List


def solve(cost: List[int], discount: List[List[int]], k: int) -> int:
    b = sorted(cost)[:k]
    total = sum(b)
    dp = {(0, 0): 0}
    for i in range(k - 1, -1, -1):
        nxt = {}

        def put(key, v):
            if key not in nxt or nxt[key] < v:
                nxt[key] = v

        for (s, p), val in dp.items():
            put((s + 1, p), val)
            if p > 0:
                put((s, p - 1), val)
            for x, y in discount:
                if s >= x - y:
                    put((s - (x - y), p + y - 1), val + b[i])
        dp = nxt
    best = 0
    for (s, p), val in dp.items():
        if p == 0 and val > best:
            best = val
    return total - best
