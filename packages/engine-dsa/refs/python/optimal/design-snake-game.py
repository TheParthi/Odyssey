from collections import deque
from typing import List


def solve(width: int, height: int, food: List[List[int]], moves: List[str]) -> List[int]:
    body = deque([0])
    cells = {0}
    eaten = 0
    over = False
    out = []
    for d in moves:
        if over:
            out.append(-1)
            continue
        head = body[-1]
        r = head // width + (d == "D") - (d == "U")
        c = head % width + (d == "R") - (d == "L")
        if r < 0 or r >= height or c < 0 or c >= width:
            over = True
            out.append(-1)
            continue
        key = r * width + c
        if eaten < len(food) and food[eaten][0] == r and food[eaten][1] == c:
            eaten += 1
        else:
            cells.discard(body.popleft())
        if key in cells:
            over = True
            out.append(-1)
            continue
        body.append(key)
        cells.add(key)
        out.append(eaten)
    return out
