from typing import List


def solve(n: int) -> List[List[str]]:
    out = []
    cols = []
    taken = [False] * n

    def place(row: int) -> None:
        if row == n:
            safe = all(a == b or abs(c - d) != abs(a - b) for a, c in enumerate(cols) for b, d in enumerate(cols))
            if safe:
                out.append(['.' * c + 'Q' + '.' * (n - c - 1) for c in cols])
            return
        for c in range(n):
            if taken[c]:
                continue
            taken[c] = True
            cols.append(c)
            place(row + 1)
            taken[c] = False
            cols.pop()

    place(0)
    return out
