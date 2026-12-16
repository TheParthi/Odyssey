from typing import List


def solve(x: int, weights: List[int]) -> int:
    n = len(weights)
    full = 1 << n
    rides = [n + 1] * full
    last = [0] * full
    rides[0] = 1
    for mask in range(full):
        rm = rides[mask]
        lm = last[mask]
        for p in range(n):
            bit = 1 << p
            if mask & bit == 0:
                nxt = mask | bit
                r = rm
                load = lm + weights[p]
                if load > x:
                    r += 1
                    load = weights[p]
                if r < rides[nxt] or (r == rides[nxt] and load < last[nxt]):
                    rides[nxt] = r
                    last[nxt] = load
    return rides[full - 1]
