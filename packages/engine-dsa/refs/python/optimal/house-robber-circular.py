from typing import Any, List, Optional

def solve(money: List[int]) -> int:
    n = len(money)
    if n == 1:
        return money[0]

    def line(lo, hi):
        prev2 = prev1 = 0
        for i in range(lo, hi + 1):
            take = money[i] + prev2
            prev2, prev1 = prev1, max(take, prev1)
        return prev1

    return max(line(0, n - 2), line(1, n - 1))
