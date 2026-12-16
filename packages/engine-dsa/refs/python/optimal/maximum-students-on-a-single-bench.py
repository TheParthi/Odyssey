from typing import List


def solve(students: List[List[int]]) -> int:
    benches = {}
    for student, bench in students:
        benches.setdefault(bench, set()).add(student)
    return max((len(g) for g in benches.values()), default=0)
