from typing import Any, List, Optional


def solve(n: int, queries: List[int]) -> int:
    odd = [0] * (n + 1)
    for q in queries:
        odd[q] ^= 1
    bit = [0] * (n + 1)
    count = 0
    for v in range(1, n + 1):
        above = 0 if v == 1 else bit[v // 2]
        bit[v] = above ^ odd[v]
        count += bit[v]
    return count
