def solve(n: int, k: int) -> bool:
    is_prime = [True] * (n + 1)
    is_prime[0] = False
    if n >= 1:
        is_prime[1] = False
    p = 2
    while p * p <= n:
        if is_prime[p]:
            for m in range(p * p, n + 1, p):
                is_prime[m] = False
        p += 1
    count = 0
    prev = 2
    for q in range(3, n + 1):
        if is_prime[q]:
            s = prev + q + 1
            if s > n:
                break
            if is_prime[s]:
                count += 1
            prev = q
    return count >= k
