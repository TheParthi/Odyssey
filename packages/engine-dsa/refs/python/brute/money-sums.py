from typing import List


def solve(n: int, coins: List[int]) -> List[int]:
    sums = set()

    def pick(i, total):
        if i == n:
            if total > 0:
                sums.add(total)
            return
        pick(i + 1, total + coins[i])
        pick(i + 1, total)

    pick(0, 0)
    return sorted(sums)
