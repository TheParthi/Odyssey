from typing import List


def solve(damage: List[int], armor: int) -> int:
    total = 0
    biggest = 0
    for d in damage:
        total += d
        biggest = max(biggest, d)
    return total - min(biggest, armor) + 1
