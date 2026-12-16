from typing import Any, List, Optional
def solve(n: int) -> List[List[int]]:
    red = [[1, 1]]
    k = 0
    for i in range(n, 1, -1):
        if k == 0:
            for j in range(1, 2 * i, 2):
                red.append([i, j])
        elif k == 1:
            red.append([i, 2])
        elif k == 2:
            for j in range(3, 2 * i, 2):
                red.append([i, j])
        else:
            red.append([i, 1])
        k = (k + 1) % 4
    return red
