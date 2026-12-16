def solve(n: int) -> int:
    MOD = 1_000_000_007
    total, nxt = 0, 1
    for i in range(1, n + 1):
        p = 1
        for _ in range(i):
            p = p * nxt % MOD
            nxt += 1
        total = (total + p) % MOD
    return total
