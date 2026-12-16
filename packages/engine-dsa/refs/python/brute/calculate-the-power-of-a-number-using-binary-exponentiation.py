def solve(x: int, n: int) -> int:
    MOD = 1000000007
    base = x % MOD
    result = 1
    for _ in range(n):
        result = result * base % MOD
    return result
