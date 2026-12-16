from typing import List


def solve(forest: List[List[int]]) -> int:
    rows, cols = len(forest), len(forest[0])
    if forest[0][0] == 0:
        return -1
    trees = []
    for r in range(rows):
        for c in range(cols):
            if forest[r][c] > 1:
                trees.append((forest[r][c], r, c))
    trees.sort()
    far = rows * cols
    sr = sc = total = 0
    for _, tr, tc in trees:
        dist = [[far] * cols for _ in range(rows)]
        dist[sr][sc] = 0
        changed = True
        while changed:
            changed = False
            for r in range(rows):
                for c in range(cols):
                    if forest[r][c] == 0:
                        continue
                    near = min(dist[r - 1][c] if r > 0 else far,
                               dist[r + 1][c] if r + 1 < rows else far,
                               dist[r][c - 1] if c > 0 else far,
                               dist[r][c + 1] if c + 1 < cols else far) + 1
                    if near < dist[r][c]:
                        dist[r][c] = near
                        changed = True
        if dist[tr][tc] == far:
            return -1
        total += dist[tr][tc]
        sr, sc = tr, tc
    return total
