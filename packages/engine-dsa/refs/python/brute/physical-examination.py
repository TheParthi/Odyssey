from typing import List


def solve(h1: List[int], h2: List[int]) -> int:
    n = len(h1)

    def best(col: int, last: int) -> int:
        if col == n:
            return 0
        result = best(col + 1, last)
        if last != 1:
            result = max(result, h1[col] + best(col + 1, 1))
        if last != 2:
            result = max(result, h2[col] + best(col + 1, 2))
        return result

    return best(0, 0)
