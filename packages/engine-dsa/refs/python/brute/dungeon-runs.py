from typing import List


def solve(hp: int, damage: List[int], requirement: List[int]) -> int:
    n = len(damage)
    total = 0
    for j in range(n):
        health = hp
        for i in range(j, n):
            health -= damage[i]
            if health >= requirement[i]:
                total += 1
    return total
