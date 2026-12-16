from typing import List


def solve(s: str, shift: List[List[int]]) -> str:
    net = 0
    for d, amount in shift:
        net += amount if d == 1 else -amount
    n = len(s)
    if n == 0:
        return s
    r = net % n
    return s[n - r:] + s[:n - r]
