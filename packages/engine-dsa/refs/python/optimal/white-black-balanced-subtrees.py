from typing import List


def solve(a: List[int], s: str) -> int:
    n = len(s)
    bal = [0] * (n + 1)
    for v in range(1, n + 1):
        bal[v] = 1 if s[v - 1] == 'W' else -1
    count = 0
    for v in range(n, 0, -1):
        if bal[v] == 0:
            count += 1
        if v > 1:
            bal[a[v - 2]] += bal[v]
    return count
