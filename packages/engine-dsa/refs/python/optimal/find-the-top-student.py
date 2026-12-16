from typing import Any, List, Optional

def solve(students: List[Student]) -> Result:
    best = students[0]
    for s in students[1:]:
        if s.marks > best.marks:
            best = s
    return Result(best.name, best.marks)
