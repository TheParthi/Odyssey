def solve(n: int, m: int) -> int:
    MOD = 1000000007
    full = 1 << n
    dp = [0] * full
    dp[0] = 1
    for _ in range(m):
        for i in range(n):
            nxt = [0] * full
            bit = 1 << i
            for mask in range(full):
                v = dp[mask]
                if v == 0:
                    continue
                if mask & bit:
                    nxt[mask ^ bit] = (nxt[mask ^ bit] + v) % MOD
                else:
                    nxt[mask | bit] = (nxt[mask | bit] + v) % MOD
                    if i + 1 < n and mask & (bit << 1) == 0:
                        nxt[mask | (bit << 1)] = (nxt[mask | (bit << 1)] + v) % MOD
            dp = nxt
    return dp[0]
