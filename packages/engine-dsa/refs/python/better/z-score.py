from typing import List


def solve(marks: List[int], k: int) -> int:
    sorted_marks = sorted(marks, reverse=True)
    x = 0
    while x < len(sorted_marks) and sorted_marks[x] >= (x + 1) * k:
        x += 1
    return x
