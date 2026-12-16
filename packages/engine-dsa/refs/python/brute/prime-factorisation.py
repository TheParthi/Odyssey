from typing import List


def solve(queries: List[int]) -> List[List[int]]:
    out: List[List[int]] = []
    for q in queries:
        f: List[int] = []
        x = q
        d = 2
        while d * d <= x:
            while x % d == 0:
                f.append(d)
                x //= d
            d += 1
        if x > 1:
            f.append(x)
        out.append(f)
    return out
