import sys
from typing import List


def solve(startTime: List[int], endTime: List[int], profit: List[int]) -> int:
    sys.setrecursionlimit(10000)
    order = sorted(range(len(startTime)), key=lambda i: startTime[i])
    memo = [-1] * len(order)

    def best(pos: int) -> int:
        if pos == len(order):
            return 0
        if memo[pos] != -1:
            return memo[pos]
        job = order[pos]
        nxt = pos + 1
        while nxt < len(order) and startTime[order[nxt]] < endTime[job]:
            nxt += 1
        memo[pos] = max(best(pos + 1), profit[job] + best(nxt))
        return memo[pos]

    return best(0)
