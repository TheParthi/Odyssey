from typing import List


def solve(start: List[int], end: List[int]) -> int:
    order = sorted(range(len(start)), key=lambda i: (end[i], i))
    count, free_after = 0, float("-inf")
    for i in order:
        if start[i] > free_after:
            count += 1
            free_after = end[i]
    return count
