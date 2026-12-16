def solve(n: int, k: int) -> int:
    MOD = 1000000007

    def place(i: int, bags: int) -> int:
        if i == n:
            return 1 if bags == k else 0
        ways = 0
        for _ in range(bags):
            ways = (ways + place(i + 1, bags)) % MOD
        if bags < k:
            ways = (ways + place(i + 1, bags + 1)) % MOD
        return ways

    return place(0, 0)
