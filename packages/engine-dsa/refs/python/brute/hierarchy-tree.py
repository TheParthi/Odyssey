from typing import List


def solve(n: int, p: List[int]) -> int:
    best = 0
    for i in range(1, n + 1):
        chain = 1
        at = i
        while p[at - 1] != -1:
            at = p[at - 1]
            chain += 1
        if chain > best:
            best = chain
    return best
