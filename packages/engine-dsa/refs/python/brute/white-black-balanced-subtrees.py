from typing import List


def solve(a: List[int], s: str) -> int:
    n = len(s)
    count = 0
    for v in range(1, n + 1):
        balance = 0
        for u in range(v, n + 1):
            x = u
            while x > v:
                x = a[x - 2]
            if x == v:
                balance += 1 if s[u - 1] == 'W' else -1
        if balance == 0:
            count += 1
    return count
