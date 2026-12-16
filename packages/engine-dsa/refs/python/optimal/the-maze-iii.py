import heapq
from typing import List


def solve(maze: List[List[int]], ball: List[int], hole: List[int]) -> str:
    rows, cols = len(maze), len(maze[0])
    dirs = ((1, 0, 'd'), (0, -1, 'l'), (0, 1, 'r'), (-1, 0, 'u'))
    INF = float('inf')
    dist = [[INF] * cols for _ in range(rows)]
    path = [[''] * cols for _ in range(rows)]
    dist[ball[0]][ball[1]] = 0
    pq = [(0, '', ball[0], ball[1])]
    while pq:
        d, p, row, col = heapq.heappop(pq)
        if row == hole[0] and col == hole[1]:
            return p
        if d > dist[row][col] or (d == dist[row][col] and p > path[row][col]):
            continue
        for dr, dc, letter in dirs:
            r, c, steps = row, col, 0
            while 0 <= r + dr < rows and 0 <= c + dc < cols and maze[r + dr][c + dc] == 0 and not (r == hole[0] and c == hole[1]):
                r += dr
                c += dc
                steps += 1
            np = p + letter
            if d + steps < dist[r][c] or (d + steps == dist[r][c] and np < path[r][c]):
                dist[r][c] = d + steps
                path[r][c] = np
                heapq.heappush(pq, (d + steps, np, r, c))
    return 'impossible'
