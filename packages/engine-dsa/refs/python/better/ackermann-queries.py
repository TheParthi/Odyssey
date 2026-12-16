from typing import Any, List, Optional
import sys

def solve(queries: List[List[int]]) -> List[int]:
    sys.setrecursionlimit(100000)
    memo = {}

    def ack(m, n):
        key = (m, n)
        if key in memo:
            return memo[key]
        value = n + 1
        if m > 0 and n == 0:
            value = ack(m - 1, 1)
        elif m > 0:
            value = ack(m - 1, ack(m, n - 1))
        memo[key] = value
        return value

    out = []
    for q in queries:
        out.append(ack(q[0], q[1]))
    return out
