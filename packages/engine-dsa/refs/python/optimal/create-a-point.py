from typing import Any, List, Optional

class Point:
    def __init__(self, px, py):
        self.x = px
        self.y = py

def solve(x: int, y: int) -> List[int]:
    p = Point(x, y)
    return [p.x, p.y]
