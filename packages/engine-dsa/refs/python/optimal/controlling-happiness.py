from typing import List


def solve(days: List[List[int]]) -> int:
    a, b, c = days[0][0], days[0][1], days[0][2]
    for d in range(1, len(days)):
        a, b, c = days[d][0] + max(b, c), days[d][1] + max(a, c), days[d][2] + max(a, b)
    return max(a, b, c)
