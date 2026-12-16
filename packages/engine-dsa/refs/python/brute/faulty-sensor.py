from typing import Any, List, Optional


def solve(sensor1: List[int], sensor2: List[int]) -> int:
    n = len(sensor1)
    fits1 = False
    fits2 = False
    for d in range(n):
        ok1 = sensor1[n - 1] != sensor2[d]
        ok2 = sensor2[n - 1] != sensor1[d]
        for j in range(n - 1):
            frm = j if j < d else j + 1
            if sensor1[j] != sensor2[frm]:
                ok1 = False
            if sensor2[j] != sensor1[frm]:
                ok2 = False
        if ok1:
            fits1 = True
        if ok2:
            fits2 = True
    if fits1 and not fits2:
        return 1
    if fits2 and not fits1:
        return 2
    return -1
