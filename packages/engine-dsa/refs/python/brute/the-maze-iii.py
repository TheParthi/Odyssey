import sys
from typing import List


def solve(maze: List[List[int]], ball: List[int], hole: List[int]) -> str:
    sys.setrecursionlimit(10000)
    rows, cols = len(maze), len(maze[0])
    dirs = ((1, 0, 'd'), (0, -1, 'l'), (0, 1, 'r'), (-1, 0, 'u'))
    on_path = [[False] * cols for _ in range(rows)]
    state = [float('inf'), 'impossible']

    def roll(row, col, dist, path):
        if row == hole[0] and col == hole[1]:
            if dist < state[0] or (dist == state[0] and path < state[1]):
                state[0] = dist
                state[1] = path
            return
        on_path[row][col] = True
        for dr, dc, letter in dirs:
            r, c, steps = row, col, 0
            while 0 <= r + dr < rows and 0 <= c + dc < cols and maze[r + dr][c + dc] == 0 and not (r == hole[0] and c == hole[1]):
                r += dr
                c += dc
                steps += 1
            if steps > 0 and not on_path[r][c] and dist + steps <= state[0]:
                roll(r, c, dist + steps, path + letter)
        on_path[row][col] = False

    roll(ball[0], ball[1], 0, '')
    return state[1]
