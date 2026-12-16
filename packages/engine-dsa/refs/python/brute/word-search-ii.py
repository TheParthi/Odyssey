from typing import Any, List, Optional

def solve(board: List[str], words: List[str]) -> List[str]:
    grid = [list(r) for r in board]
    rows, cols = len(grid), len(grid[0])

    def dfs(word, y, x, k):
        if k == len(word):
            return True
        if y < 0 or x < 0 or y >= rows or x >= cols or grid[y][x] != word[k]:
            return False
        grid[y][x] = '#'
        hit = dfs(word, y + 1, x, k + 1) or dfs(word, y - 1, x, k + 1) or dfs(word, y, x + 1, k + 1) or dfs(word, y, x - 1, k + 1)
        grid[y][x] = board[y][x]
        return hit

    found = []
    for w in words:
        hit = False
        for r in range(rows):
            for c in range(cols):
                if dfs(w, r, c, 0):
                    hit = True
                    break
            if hit:
                break
        if hit:
            found.append(w)
    return sorted(found)
