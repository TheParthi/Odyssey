from collections import deque
from typing import Any, List, Optional

def solve(image: List[List[int]], sr: int, sc: int, newColor: int) -> List[List[int]]:
    old = image[sr][sc]
    if old == newColor:
        return image
    rows, cols = len(image), len(image[0])
    image[sr][sc] = newColor
    queue = deque([(sr, sc)])
    while queue:
        r, c = queue.popleft()
        for y, x in ((r + 1, c), (r - 1, c), (r, c + 1), (r, c - 1)):
            if 0 <= y < rows and 0 <= x < cols and image[y][x] == old:
                image[y][x] = newColor
                queue.append((y, x))
    return image
