from typing import List


def solve(hens: List[int], grains: List[int]) -> int:
    hens.sort()
    grains.sort()

    def can_eat(t: int) -> bool:
        j = 0
        for h in hens:
            if j == len(grains):
                return True
            reach = h + t
            if grains[j] < h:
                d = h - grains[j]
                if d > t:
                    return False
                reach = max(h + t - 2 * d, h + (t - d) // 2)
            while j < len(grains) and grains[j] <= reach:
                j += 1
        return j == len(grains)

    t = 0
    while True:
        if can_eat(t):
            return t
        t += 1
