from typing import Any, List, Optional

def solve(a: int, b: int) -> List[int]:
    x, y = a, b
    temp = x
    x = y
    y = temp
    return [x, y]
