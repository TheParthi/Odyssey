from typing import List


def solve(boxes: List[int], warehouse: List[int]) -> int:
    n = len(warehouse)
    reach = []
    small = sorted(boxes)
    for i in range(n):
        from_left = warehouse[i]
        for k in range(i):
            from_left = min(from_left, warehouse[k])
        from_right = warehouse[i]
        for k in range(i + 1, n):
            from_right = min(from_right, warehouse[k])
        reach.append(max(from_left, from_right))
    reach.sort(reverse=True)
    for c in range(min(len(small), n), 0, -1):
        ok = True
        for k in range(c):
            if small[c - 1 - k] > reach[k]:
                ok = False
        if ok:
            return c
    return 0
