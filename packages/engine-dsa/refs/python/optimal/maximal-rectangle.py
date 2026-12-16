from typing import Any, List, Optional


def solve(grid: List[List[int]]) -> int:
    cols = len(grid[0])
    heights = [0] * cols
    best = 0
    for row in grid:
        for c in range(cols):
            heights[c] = heights[c] + 1 if row[c] == 1 else 0
        st = []
        for i in range(cols + 1):
            h = 0 if i == cols else heights[i]
            while st and heights[st[-1]] >= h:
                t = st.pop()
                left = st[-1] if st else -1
                best = max(best, heights[t] * (i - left - 1))
            st.append(i)
    return best
