from typing import Any, List, Optional

def solve(r: int, l: int, b: int) -> List[int]:
    hundredths = 0
    for _ in range(r):
        hundredths += 314 * r
    circle = hundredths // 100
    rect = 0
    for _ in range(b):
        rect += l
    return [circle, rect]
