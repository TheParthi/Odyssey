from typing import Any, List, Optional

def solve(tasks: List[Task], target: int) -> int:
    tally = [0, 0, 0]
    for t in tasks:
        tally[t.status] += 1
    return tally[target]
