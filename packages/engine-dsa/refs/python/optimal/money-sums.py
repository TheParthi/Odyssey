from typing import List


def solve(n: int, coins: List[int]) -> List[int]:
    total = sum(coins)
    can = [False] * (total + 1)
    can[0] = True
    top = 0
    for i in range(n):
        c = coins[i]
        top += c
        for s in range(top, c - 1, -1):
            if can[s - c]:
                can[s] = True
    return [s for s in range(1, total + 1) if can[s]]
