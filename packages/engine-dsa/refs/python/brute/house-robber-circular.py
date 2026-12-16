from typing import Any, List, Optional

def solve(money: List[int]) -> int:
    n = len(money)
    if n == 1:
        return money[0]

    def best(lo, i):
        if i < lo:
            return 0
        if i == lo:
            return money[lo]
        return max(money[i] + best(lo, i - 2), best(lo, i - 1))

    return max(best(0, n - 2), best(1, n - 1))
