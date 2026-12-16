from typing import List


def solve(fruits: List[int]) -> int:
    best = 0
    for i in range(len(fruits)):
        kinds = set()
        for j in range(i, len(fruits)):
            kinds.add(fruits[j])
            if len(kinds) > 2:
                break
            best = max(best, j - i + 1)
    return best
