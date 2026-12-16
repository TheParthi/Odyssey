from typing import List


def solve(n: int) -> List[int]:
    ways = {}
    a = 1
    while 2 * a * a * a <= n:
        b = a
        while a ** 3 + b ** 3 <= n:
            x = a ** 3 + b ** 3
            ways[x] = ways.get(x, 0) + 1
            b += 1
        a += 1
    return sorted(x for x, k in ways.items() if k >= 2)
