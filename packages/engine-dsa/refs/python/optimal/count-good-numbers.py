from typing import Any, List, Optional

MOD = 1_000_000_007

def solve(n: int) -> int:
    def power(base: int, exp: int) -> int:
        if exp == 0:
            return 1
        half = power(base, exp // 2)
        sq = half * half % MOD
        return sq * base % MOD if exp % 2 == 1 else sq

    evens = (n + 1) // 2
    odds = n // 2
    return power(5, evens) * power(4, odds) % MOD
