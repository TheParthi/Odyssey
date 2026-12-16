from typing import Any, List, Optional

def solve(width: int, height: int, food: List[List[int]], moves: List[str]) -> List[int]:
    body = [(0, 0)]
    eaten = 0
    over = False
    out = []
    for direction in moves:
        if over:
            out.append(-1)
            continue
        hr, hc = body[-1]
        r = hr + (1 if direction == "D" else 0) - (1 if direction == "U" else 0)
        c = hc + (1 if direction == "R" else 0) - (1 if direction == "L" else 0)
        if r < 0 or r >= height or c < 0 or c >= width:
            over = True
            out.append(-1)
            continue
        if eaten < len(food) and food[eaten][0] == r and food[eaten][1] == c:
            eaten += 1
        else:
            body.pop(0)
        hit = False
        for br, bc in body:
            if br == r and bc == c:
                hit = True
        if hit:
            over = True
            out.append(-1)
            continue
        body.append((r, c))
        out.append(eaten)
    return out
