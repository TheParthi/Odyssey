from typing import List


def solve(cells: List[int], n: int) -> List[int]:
    state = 0
    for b in cells:
        state = state * 2 + b
    seen = {}
    day = 0
    while day < n:
        if state in seen:
            period = day - seen[state]
            day = n - ((n - day) % period)
            seen.clear()
            continue
        seen[state] = day
        state = ~((state << 1) ^ (state >> 1)) & 126
        day += 1
    return [(state >> (7 - i)) & 1 for i in range(8)]
