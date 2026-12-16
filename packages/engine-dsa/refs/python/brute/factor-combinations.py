from typing import List


def solve(n: int) -> List[List[int]]:
    res = []
    path = []

    def build(start: int, rem: int) -> None:
        for f in range(start, rem + 1):
            if rem % f != 0:
                continue
            path.append(f)
            if f == rem:
                if len(path) >= 2:
                    res.append(path[:])
            else:
                build(f, rem // f)
            path.pop()

    build(2, n)
    return res
