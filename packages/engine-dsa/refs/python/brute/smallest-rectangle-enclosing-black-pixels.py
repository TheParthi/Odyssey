from typing import List


def solve(image: List[str], x: int, y: int) -> int:
    rows = len(image)
    cols = len(image[0])
    top = rows
    bottom = -1
    left = cols
    right = -1
    for r in range(rows):
        for c in range(cols):
            if image[r][c] == '1':
                top = min(top, r)
                bottom = max(bottom, r)
                left = min(left, c)
                right = max(right, c)
    return (bottom - top + 1) * (right - left + 1)
