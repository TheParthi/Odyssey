from typing import List


def solve(roll: List[int], names: List[str]) -> List[Result]:
    students = []
    for i in range(len(roll)):
        s = Result()
        s.roll = roll[i]
        s.name = names[i]
        students.append(s)
    return students
