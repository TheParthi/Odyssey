from typing import Any, List, Optional


def solve(n: int) -> List[List[int]]:
    red = []
    for i in range(1, n + 1):
        phase = (n - i) % 4
        for j in range(1, 2 * i):
            up = j % 2 == 1
            if i == 1:
                pick = True
            elif phase == 0:
                pick = up
            elif phase == 1:
                pick = j == 2
            elif phase == 2:
                pick = up and j >= 3
            else:
                pick = j == 1
            if pick:
                red.append([i, j])
    return red
