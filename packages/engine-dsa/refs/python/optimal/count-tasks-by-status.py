from typing import Any, List, Optional

def solve(tasks: List[Task], target: int) -> int:
    count = 0
    for t in tasks:
        if t.status == target:
            count += 1
    return count
