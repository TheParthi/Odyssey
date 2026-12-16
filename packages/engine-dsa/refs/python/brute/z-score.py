from typing import List


def solve(marks: List[int], k: int) -> int:
    n = len(marks)
    best = 0
    for x in range(1, n + 1):
        count = 0
        for j in range(n):
            if marks[j] >= x * k:
                count += 1
        if count >= x:
            best = x
    return best
