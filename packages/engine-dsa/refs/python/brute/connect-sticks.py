from typing import Any, List, Optional

def solve(sticks: List[int]) -> int:
    rest = list(sticks)
    cost = 0
    while len(rest) > 1:
        rest.sort()
        joined = rest[0] + rest[1]
        cost += joined
        rest[0:2] = [joined]
    return cost
