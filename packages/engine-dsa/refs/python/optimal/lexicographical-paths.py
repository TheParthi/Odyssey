from typing import List


def solve(n: int, grid: List[str]) -> str:
    rows = [0]
    out = [grid[0][0]]
    for d in range(1, 2 * n - 1):
        cand = []
        seen = set()
        for r in rows:
            for c in ((r + 1) if r + 1 < n else None, r if d - r < n else None):
                if c is not None and c not in seen:
                    seen.add(c)
                    cand.append(c)
        low = min(grid[r][d - r] for r in cand)
        rows = [r for r in cand if grid[r][d - r] == low]
        out.append(low)
    return ''.join(out)
