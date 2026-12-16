def solve(n: int) -> int:
    MOD = 1000000007
    wide, split = 1, 1
    for _ in range(2, n + 1):
        wide, split = (2 * wide + split) % MOD, (wide + 4 * split) % MOD
    return (wide + split) % MOD
