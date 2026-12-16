from typing import List


def solve(queries: List[List[int]]) -> List[int]:
    out: List[int] = []
    for l, r in queries:
        count = 0
        for x in range(max(l, 2), r + 1):
            prime = True
            d = 2
            while d * d <= x:
                if x % d == 0:
                    prime = False
                    break
                d += 1
            if prime:
                count += 1
        out.append(count)
    return out
