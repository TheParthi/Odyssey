from typing import List


def solve(n: int) -> List[int]:
    primes = []
    for i in range(2, n + 1):
        prime = True
        j = 2
        while j * j <= i:
            if i % j == 0:
                prime = False
                break
            j += 1
        if prime:
            primes.append(i)
    return primes
