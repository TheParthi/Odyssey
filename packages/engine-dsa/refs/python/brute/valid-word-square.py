from typing import Any, List, Optional


def solve(words: List[str]) -> bool:
    size = len(words)
    for w in words:
        size = max(size, len(w))
    grid = []
    for r in range(size):
        row = words[r] if r < len(words) else ''
        grid.append(list(row.ljust(size, '.')))
    for r in range(size):
        for c in range(r + 1, size):
            if grid[r][c] != grid[c][r]:
                return False
    return True
