from typing import List


def solve(heights: List[int], volume: int, k: int) -> List[int]:
    h = list(heights)
    for _ in range(volume):
        spot = k
        i = k
        while i > 0 and h[i - 1] <= h[i]:
            if h[i - 1] < h[i]:
                spot = i - 1
            i -= 1
        if spot == k:
            i = k
            while i < len(h) - 1 and h[i + 1] <= h[i]:
                if h[i + 1] < h[i]:
                    spot = i + 1
                i += 1
        h[spot] += 1
    return h
