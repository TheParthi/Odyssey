from typing import List


def solve(present: List[int], future: List[int], budget: int) -> int:
    n = len(present)

    def pick(i, left):
        if i == n:
            return 0
        best = pick(i + 1, left)
        if present[i] <= left:
            best = max(best, future[i] - present[i] + pick(i + 1, left - present[i]))
        return best

    return pick(0, budget)
