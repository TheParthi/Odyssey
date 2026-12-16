from typing import Any, List, Optional


def solve(perm: List[int]) -> int:
    MOD = 1000000007
    n = len(perm)
    fact = [1]
    for i in range(1, n + 1):
        fact.append(fact[i - 1] * i % MOD)
    tree = [0] * (n + 1)
    rank = 0
    for i in range(n):
        seen = 0
        p = perm[i] - 1
        while p > 0:
            seen += tree[p]
            p -= p & -p
        smaller = perm[i] - 1 - seen
        rank = (rank + smaller * fact[n - 1 - i]) % MOD
        p = perm[i]
        while p <= n:
            tree[p] += 1
            p += p & -p
    return rank
