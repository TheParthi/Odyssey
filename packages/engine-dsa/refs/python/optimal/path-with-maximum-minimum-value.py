from typing import List


def solve(grid: List[List[int]]) -> int:
    rows, cols = len(grid), len(grid[0])
    total = rows * cols
    last = total - 1
    parent = list(range(total))

    def find(x):
        while parent[x] != x:
            parent[x] = parent[parent[x]]
            x = parent[x]
        return x

    order = sorted(range(total), key=lambda k: -grid[k // cols][k % cols])
    opened = [False] * total
    for cell in order:
        r, c = divmod(cell, cols)
        opened[cell] = True
        for dr, dc in ((1, 0), (-1, 0), (0, 1), (0, -1)):
            nr, nc = r + dr, c + dc
            if 0 <= nr < rows and 0 <= nc < cols and opened[nr * cols + nc]:
                parent[find(cell)] = find(nr * cols + nc)
        if find(0) == find(last):
            return grid[r][c]
    return -1
