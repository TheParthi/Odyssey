from typing import Any, List, Optional

def solve(light: int) -> str:
    if light == 0:
        return "Red"
    elif light == 1:
        return "Yellow"
    return "Green"
