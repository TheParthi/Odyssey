def solve(n: int, k: int, d: int) -> int:
    MOD = 1000000007
    al = [0] * (n + 1)
    light = [0] * (n + 1)
    al[0] = light[0] = 1
    for s in range(1, n + 1):
        for w in range(1, min(k, s) + 1):
            al[s] = (al[s] + al[s - w]) % MOD
            if w < d:
                light[s] = (light[s] + light[s - w]) % MOD
    return (al[n] - light[n]) % MOD
