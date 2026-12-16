from typing import Any, List, Optional

def solve(a: int, b: int) -> List[int]:
    x, y = a, b
    x = x + y
    y = x - y
    x = x - y
    return [x, y]
