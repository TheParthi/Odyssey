from typing import List


def solve(points: List[List[int]]) -> int:
    n = len(points)
    full = (1 << n) - 1

    def cover(mask: int) -> int:
        if mask == full:
            return 0
        i = 0
        while mask & (1 << i):
            i += 1
        if (mask | (1 << i)) == full:
            return 1
        best = n
        for j in range(i + 1, n):
            if not mask & (1 << j):
                nxt = mask
                for k in range(n):
                    if (points[j][0] - points[i][0]) * (points[k][1] - points[i][1]) == (points[j][1] - points[i][1]) * (points[k][0] - points[i][0]):
                        nxt |= 1 << k
                best = min(best, 1 + cover(nxt))
        return best

    return cover(0)
