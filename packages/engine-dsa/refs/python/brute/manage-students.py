from typing import List


def solve(roll: List[int], names: List[str]) -> List[Result]:
    n = len(roll)
    students = []
    for _ in range(n):
        students.append(Result("", 0))
    for i in range(n):
        students[i].roll = roll[i]
    for i in range(n):
        students[i].name = names[i]
    return students
