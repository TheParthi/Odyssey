def solve(n: int) -> int:
    MOD = 1000000007
    prev2, prev1 = 1, 0
    for m in range(2, n + 1):
        prev2, prev1 = prev1, (m - 1) * (prev1 + prev2) % MOD
    return prev1
