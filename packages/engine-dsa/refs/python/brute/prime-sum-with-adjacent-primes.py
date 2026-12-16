def solve(n: int, k: int) -> bool:
    primes = []
    for x in range(2, n + 1):
        prime = True
        d = 2
        while d * d <= x:
            if x % d == 0:
                prime = False
                break
            d += 1
        if prime:
            primes.append(x)
    count = 0
    for i in range(len(primes) - 1):
        s = primes[i] + primes[i + 1] + 1
        if s <= n and s in primes:
            count += 1
    return count >= k
