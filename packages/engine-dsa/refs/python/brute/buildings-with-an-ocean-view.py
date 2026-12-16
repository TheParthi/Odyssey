from typing import Any, List, Optional

def solve(heights: List[int]) -> List[int]:
    out = []
    for i in range(len(heights)):
        open_view = True
        for j in range(i + 1, len(heights)):
            if heights[j] >= heights[i]:
                open_view = False
                break
        if open_view:
            out.append(i)
    return out
