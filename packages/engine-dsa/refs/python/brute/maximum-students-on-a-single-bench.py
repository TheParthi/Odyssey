from typing import Any, List, Optional


def solve(students: List[List[int]]) -> int:
    best = 0
    for i in range(len(students)):
        bench = students[i][1]
        seen = []
        for sid, b in students:
            if b == bench and sid not in seen:
                seen.append(sid)
        best = max(best, len(seen))
    return best
