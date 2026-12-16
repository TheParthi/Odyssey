from typing import List


def solve(h: List[int]) -> int:
    def worst(i):
        if i == 0:
            return 0
        one = max(worst(i - 1), abs(h[i] - h[i - 1]))
        if i == 1:
            return one
        two = max(worst(i - 2), abs(h[i] - h[i - 2]))
        return min(one, two)

    return worst(len(h) - 1)
