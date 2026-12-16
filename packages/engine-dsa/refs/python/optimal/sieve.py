from typing import List


def solve(n: int) -> List[int]:
    composite = [False] * (n + 1)
    primes = []
    for p in range(2, n + 1):
        if composite[p]:
            continue
        primes.append(p)
        for m in range(p * p, n + 1, p):
            composite[m] = True
    return primes
