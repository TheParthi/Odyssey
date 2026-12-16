from typing import Any, List, Optional

def solve(a: int, b: int) -> bool:
    if a == b:
        return False
    return a == 2 or b == 2
