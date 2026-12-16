from typing import List


def solve(forest: List[str], queries: List[List[int]]) -> List[int]:
    out: List[int] = []
    for r1, c1, r2, c2 in queries:
        count = 0
        for r in range(r1, r2 + 1):
            for c in range(c1, c2 + 1):
                if forest[r - 1][c - 1] == '*':
                    count += 1
        out.append(count)
    return out
