from typing import List


def solve(tasks: List[List[int]]) -> int:
    order = sorted(tasks, key=lambda t: t[0])
    time = 0
    total = 0
    for duration, deadline in order:
        time += duration
        total += deadline - time
    return total
