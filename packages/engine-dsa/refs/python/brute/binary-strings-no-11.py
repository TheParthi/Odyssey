from typing import List


def solve(n: int) -> List[str]:
    out = []
    for x in range(1 << n):
        s = format(x, 'b').zfill(n)
        if '11' not in s:
            out.append(s)
    return out
