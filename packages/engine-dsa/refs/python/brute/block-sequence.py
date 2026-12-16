from typing import List


def solve(a: List[int]) -> int:
    n = len(a)

    def best(i: int) -> int:
        if i == n:
            return 0
        skip = 1 + best(i + 1)
        end = i + a[i] + 1
        if end > n:
            return skip
        return min(skip, best(end))

    return best(0)
