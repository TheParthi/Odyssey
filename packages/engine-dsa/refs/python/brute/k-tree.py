def solve(n: int, k: int, d: int) -> int:
    MOD = 1000000007

    def paths(rest: int, heavy: bool) -> int:
        if rest == 0:
            return 1 if heavy else 0
        ways = 0
        for w in range(1, min(k, rest) + 1):
            ways = (ways + paths(rest - w, heavy or w >= d)) % MOD
        return ways

    return paths(n, False)
