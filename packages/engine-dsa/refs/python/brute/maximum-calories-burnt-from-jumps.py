from typing import Any, List, Optional

def solve(heights: List[int]) -> int:
    n = len(heights)
    used = [False] * n

    def tour(frm, left):
        if left == 0:
            return 0
        best = 0
        for i in range(n):
            if used[i]:
                continue
            used[i] = True
            gain = (frm - heights[i]) ** 2 + tour(heights[i], left - 1)
            used[i] = False
            best = max(best, gain)
        return best

    return tour(0, n)
