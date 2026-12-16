import sys
from typing import List


def solve(height: int, width: int, bricks: List[int]) -> int:
    sys.setrecursionlimit(10000)
    MOD = 1000000007
    rows = []

    def build(pos, mask):
        if pos == width:
            rows.append(mask)
            return
        for b in bricks:
            if pos + b <= width:
                build(pos + b, mask | (1 << (pos + b)) if pos + b < width else mask)

    def stack(level, below):
        if level == height:
            return 1
        ways = 0
        for row in rows:
            if row & below == 0:
                ways += stack(level + 1, row)
        return ways % MOD

    build(0, 0)
    return stack(0, 0) % MOD
