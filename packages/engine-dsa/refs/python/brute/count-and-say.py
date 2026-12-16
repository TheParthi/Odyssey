from typing import List


def solve(n: int) -> str:
    term = '1'
    for _ in range(2, n + 1):
        groups: List[List] = []
        for ch in term:
            if groups and groups[-1][0] == ch:
                groups[-1][1] += 1
            else:
                groups.append([ch, 1])
        term = ''.join(str(c) + d for d, c in groups)
    return term
