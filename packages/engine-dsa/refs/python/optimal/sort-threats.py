from typing import Any, List, Optional

def solve(threats: List[List[int]]) -> List[List[int]]:
    threats.sort(key=lambda t: (-(2 * t[1] + t[2]), t[0]))
    return threats
