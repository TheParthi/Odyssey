from typing import List


def solve(hens: List[int], grains: List[int]) -> int:
    hens = sorted(hens)
    grains = sorted(grains)
    g = len(grains)

    def can_eat(t):
        j = 0
        for h in hens:
            if j == g:
                return True
            reach = h + t
            if grains[j] < h:
                d = h - grains[j]
                if d > t:
                    return False
                reach = max(h + t - 2 * d, h + (t - d) // 2)
            while j < g and grains[j] <= reach:
                j += 1
        return j == g

    lo, hi = 0, abs(hens[0] - grains[0]) + grains[-1] - grains[0]
    while lo < hi:
        mid = (lo + hi) // 2
        if can_eat(mid):
            hi = mid
        else:
            lo = mid + 1
    return lo
