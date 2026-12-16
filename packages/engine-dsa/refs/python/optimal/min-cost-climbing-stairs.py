from typing import Any, List, Optional

def solve(cost: List[int]) -> int:
    back2 = back1 = 0
    for i in range(2, len(cost) + 1):
        here = min(back1 + cost[i - 1], back2 + cost[i - 2])
        back2, back1 = back1, here
    return back1
