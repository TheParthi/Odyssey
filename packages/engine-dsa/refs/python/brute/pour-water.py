from typing import List


def solve(heights: List[int], volume: int, k: int) -> List[int]:
    h = heights[:]
    for _ in range(volume):
        spot = k
        for p in range(k - 1, -1, -1):
            ok = True
            for q in range(p, k):
                if h[q] > h[q + 1]:
                    ok = False
            if ok and h[p] < h[spot]:
                spot = p
        if spot == k:
            for p in range(k + 1, len(h)):
                ok = True
                for q in range(k, p):
                    if h[q + 1] > h[q]:
                        ok = False
                if ok and h[p] < h[spot]:
                    spot = p
        h[spot] += 1
    return h
