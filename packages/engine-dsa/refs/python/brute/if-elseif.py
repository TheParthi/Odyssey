from typing import Any, List, Optional

def solve(marks: int) -> str:
    grade = ''
    if 90 <= marks <= 100:
        grade = 'Grade A'
    if 70 <= marks <= 89:
        grade = 'Grade B'
    if 50 <= marks <= 69:
        grade = 'Grade C'
    if 35 <= marks <= 49:
        grade = 'Grade D'
    if marks < 35:
        grade = 'Fail'
    return grade
