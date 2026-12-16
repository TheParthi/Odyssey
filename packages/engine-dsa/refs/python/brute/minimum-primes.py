def solve(n: int, m: int) -> int:
    primes = []
    x = 2
    while len(primes) < m:
        is_prime = True
        d = 2
        while d * d <= x:
            if x % d == 0:
                is_prime = False
            d += 1
        if is_prime:
            primes.append(x)
        x += 1

    def fewest(rest):
        if rest == 0:
            return 0
        best = float('inf')
        for p in primes:
            if p <= rest:
                best = min(best, 1 + fewest(rest - p))
        return best

    ans = fewest(n)
    return -1 if ans == float('inf') else ans
