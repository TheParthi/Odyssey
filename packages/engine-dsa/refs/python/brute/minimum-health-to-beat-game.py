from typing import List


def solve(damage: List[int], armor: int) -> int:
    best = None
    for use in range(len(damage)):
        lost = 0
        for i in range(len(damage)):
            lost += max(0, damage[i] - armor) if i == use else damage[i]
        best = lost if best is None else min(best, lost)
    return best + 1
