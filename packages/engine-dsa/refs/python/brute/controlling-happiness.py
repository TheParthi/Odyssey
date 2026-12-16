from typing import List


def solve(days: List[List[int]]) -> int:
    def go(d, last):
        if d == len(days):
            return 0
        best = 0
        for act in range(3):
            if act == last:
                continue
            best = max(best, days[d][act] + go(d + 1, act))
        return best

    return go(0, -1)
