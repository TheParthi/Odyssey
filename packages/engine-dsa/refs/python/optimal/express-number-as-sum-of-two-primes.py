def solve(n: int) -> bool:
    prime = [True] * (n + 1)
    prime[0] = prime[1] = False
    p = 2
    while p * p <= n:
        if prime[p]:
            for m in range(p * p, n + 1, p):
                prime[m] = False
        p += 1
    for a in range(2, n // 2 + 1):
        if prime[a] and prime[n - a]:
            return True
    return False
