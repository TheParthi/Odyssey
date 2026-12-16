from typing import Any, List, Optional

def solve(values: List[int]) -> List[int]:
    n = 0
    while n < len(values):
        n += 1
    printed = []
    for k in range(n - 1, -1, -1):
        steps = 0
        at = 0
        while steps < k:
            at += 1
            steps += 1
        printed.append(values[at])
    return printed
