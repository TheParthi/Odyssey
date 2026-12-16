from typing import Any, List, Optional

def solve(heights: List[List[int]]) -> List[List[int]]:
    rows = len(heights)
    cols = len(heights[0])
    answer = [[0] * cols for _ in range(rows)]
    for r in range(rows):
        for c in range(cols):
            h = heights[r][c]
            block = 0
            for k in range(c + 1, cols):
                if block < h and block < heights[r][k]:
                    answer[r][c] += 1
                block = max(block, heights[r][k])
            block = 0
            for k in range(r + 1, rows):
                if block < h and block < heights[k][c]:
                    answer[r][c] += 1
                block = max(block, heights[k][c])
    return answer
