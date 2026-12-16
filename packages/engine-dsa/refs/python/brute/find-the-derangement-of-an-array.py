def solve(n: int) -> int:
    MOD = 1000000007

    def d(m):
        if m == 1:
            return 0
        if m == 2:
            return 1
        return (m - 1) * ((d(m - 1) + d(m - 2)) % MOD) % MOD

    return d(n)
