from typing import Any, List, Optional

def solve(px: int, py: int, changeX: int, changeY: int) -> List[int]:
    p = {'x': px, 'y': py}
    def move_point(q, dx, dy):
        q['x'] += dx
        q['y'] += dy
    move_point(p, changeX, changeY)
    return [p['x'], p['y']]
