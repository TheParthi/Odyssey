def solve(x: int, n: int) -> int:
    MOD = 1000000007
    base = x % MOD

    def power(e: int) -> int:
        if e == 0:
            return 1
        half = power(e // 2)
        sq = half * half % MOD
        if e % 2 == 1:
            return sq * base % MOD
        return sq

    return power(n)
