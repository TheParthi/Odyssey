from typing import List


def solve(n: int) -> List[List[int]]:
    res = []
    path = []

    def build(start, rem):
        f = start
        while f * f <= rem:
            if rem % f == 0:
                path.append(f)
                build(f, rem // f)
                res.append(path + [rem // f])
                path.pop()
            f += 1

    build(2, n)
    return res
