def solve(s: str) -> int:
    M = 1000000007
    cnt = [0] * 26
    for ch in s:
        cnt[ord(ch) - 97] += 1
    n = len(s)
    fact = [1] * (n + 1)
    for i in range(1, n + 1):
        fact[i] = fact[i - 1] * i % M
    inv = [0, 1] + [0] * max(0, n - 1)
    for i in range(2, n + 1):
        inv[i] = (M - (M // i) * inv[M % i] % M) % M
    inv_fact = [1] * (n + 1)
    for i in range(1, n + 1):
        inv_fact[i] = inv_fact[i - 1] * inv[i] % M
    top = max(cnt)
    total = 0
    for k in range(1, top + 1):
        prod = 1
        for c in cnt:
            if c >= k:
                prod = prod * (1 + fact[c] * inv_fact[k] % M * inv_fact[c - k]) % M
        total = (total + prod - 1) % M
    return total
