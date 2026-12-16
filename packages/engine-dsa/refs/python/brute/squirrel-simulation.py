from typing import List


def solve(height: int, width: int, tree: List[int], squirrel: List[int], nuts: List[List[int]]) -> int:
    best = None
    for first in range(len(nuts)):
        total = abs(squirrel[0] - nuts[first][0]) + abs(squirrel[1] - nuts[first][1])
        total += abs(nuts[first][0] - tree[0]) + abs(nuts[first][1] - tree[1])
        for j in range(len(nuts)):
            if j != first:
                total += 2 * (abs(nuts[j][0] - tree[0]) + abs(nuts[j][1] - tree[1]))
        best = total if best is None else min(best, total)
    return best
