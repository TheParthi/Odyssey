from typing import List


def solve(forest: List[str], queries: List[List[int]]) -> List[int]:
    n = len(forest)
    pre = [[0] * (n + 1) for _ in range(n + 1)]
    for r in range(1, n + 1):
        for c in range(1, n + 1):
            tree = 1 if forest[r - 1][c - 1] == '*' else 0
            pre[r][c] = tree + pre[r - 1][c] + pre[r][c - 1] - pre[r - 1][c - 1]
    return [pre[r2][c2] - pre[r1 - 1][c2] - pre[r2][c1 - 1] + pre[r1 - 1][c1 - 1] for r1, c1, r2, c2 in queries]
