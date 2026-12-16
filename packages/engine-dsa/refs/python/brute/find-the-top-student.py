from typing import Any, List, Optional

def solve(students: List[Student]) -> Result:
    highest = -1.0
    for s in students:
        highest = max(highest, s.marks)
    for s in students:
        if s.marks == highest:
            return Result(s.name, s.marks)
    return None
