from typing import Any, List, Optional

def solve(cost: List[int]) -> int:
    n = len(cost)

    def pay(i):
        if i >= n:
            return 0
        one = pay(i + 1)
        two = pay(i + 2)
        return cost[i] + min(one, two)

    return min(pay(0), pay(1))
