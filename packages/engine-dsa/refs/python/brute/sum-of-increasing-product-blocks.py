from typing import Any, List, Optional

def solve(n: int) -> int:
    MOD = 1000000007
    all_nums = list(range(1, n * (n + 1) // 2 + 1))
    total = 0
    pos = 0
    for i in range(1, n + 1):
        p = 1
        for _ in range(i):
            p = p * all_nums[pos] % MOD
            pos += 1
        total = (total + p) % MOD
    return total
