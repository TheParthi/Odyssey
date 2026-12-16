from typing import List


def solve(forest: List[List[int]]) -> int:
    rows, cols = len(forest), len(forest[0])
    if forest[0][0] == 0:
        return -1
    trees = sorted((forest[r][c], r, c) for r in range(rows) for c in range(cols) if forest[r][c] > 1)
    moves = ((1, 0), (-1, 0), (0, 1), (0, -1))
    sr = sc = total = 0
    for _, tr, tc in trees:
        seen = [[False] * cols for _ in range(rows)]
        seen[sr][sc] = True
        queue = [(sr, sc)]
        steps = 0
        found = sr == tr and sc == tc
        while not found and queue:
            nxt = []
            for r, c in queue:
                for dr, dc in moves:
                    nr, nc = r + dr, c + dc
                    if nr < 0 or nc < 0 or nr >= rows or nc >= cols or seen[nr][nc] or forest[nr][nc] == 0:
                        continue
                    seen[nr][nc] = True
                    nxt.append((nr, nc))
            queue = nxt
            steps += 1
            found = seen[tr][tc]
        if not found:
            return -1
        total += steps
        sr, sc = tr, tc
    return total
