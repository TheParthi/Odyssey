from typing import List


def solve(heights: List[int]) -> List[int]:
    out = []
    tallest = 0
    for i in range(len(heights) - 1, -1, -1):
        if heights[i] > tallest:
            out.append(i)
            tallest = heights[i]
    return out[::-1]
