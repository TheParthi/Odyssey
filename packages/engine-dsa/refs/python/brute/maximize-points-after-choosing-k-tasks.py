from typing import List


def solve(technique1: List[int], technique2: List[int], k: int) -> int:
    n = len(technique1)

    def best(i: int, ones: int) -> float:
        if i == n:
            return 0 if ones >= k else float('-inf')
        a = technique1[i] + best(i + 1, ones + 1)
        b = technique2[i] + best(i + 1, ones)
        return max(a, b)

    return int(best(0, 0))
