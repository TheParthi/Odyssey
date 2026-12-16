from typing import Any, List, Optional


def solve(perm: List[int]) -> int:
    MOD = 1000000007
    n = len(perm)
    fact = [1]
    for i in range(1, n + 1):
        fact.append(fact[i - 1] * i % MOD)
    rank = 0
    for i in range(n):
        smaller = 0
        for j in range(i + 1, n):
            if perm[j] < perm[i]:
                smaller += 1
        rank = (rank + smaller * fact[n - 1 - i]) % MOD
    return rank
