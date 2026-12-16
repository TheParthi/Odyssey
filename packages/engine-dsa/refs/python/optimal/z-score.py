from typing import List


def solve(marks: List[int], k: int) -> int:
    n = len(marks)
    bucket = [0] * (n + 1)
    for m in marks:
        bucket[min(n, m // k)] += 1
    at_least = 0
    for x in range(n, 0, -1):
        at_least += bucket[x]
        if at_least >= x:
            return x
    return 0
