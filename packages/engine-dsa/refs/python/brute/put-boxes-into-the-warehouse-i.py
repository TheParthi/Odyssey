from typing import List


def solve(boxes: List[int], warehouse: List[int]) -> int:
    b = sorted(boxes)
    n = len(warehouse)
    for k in range(min(len(b), n), 0, -1):
        ok = True
        t = 0
        while t < k and ok:
            cap = warehouse[0]
            for r in range(1, k - t):
                cap = min(cap, warehouse[r])
            if b[t] > cap:
                ok = False
            t += 1
        if ok:
            return k
    return 0
