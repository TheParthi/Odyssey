from typing import List


def solve(n: int) -> List[int]:
    res = []
    a = 1
    while 2 * a * a * a <= n:
        b = a
        while a * a * a + b * b * b <= n:
            x = a * a * a + b * b * b
            c = a + 1
            while 2 * c * c * c <= x:
                d = round((x - c * c * c) ** (1 / 3))
                if d >= c and c * c * c + d * d * d == x and x not in res:
                    res.append(x)
                c += 1
            b += 1
        a += 1
    res.sort()
    return res
