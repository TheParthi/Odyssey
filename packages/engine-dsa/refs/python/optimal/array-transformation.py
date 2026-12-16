from typing import List


def solve(arr: List[int]) -> List[int]:
    a = arr[:]
    changed = True
    while changed:
        changed = False
        prev = a[0]
        for i in range(1, len(a) - 1):
            old = a[i]
            if old < prev and old < a[i + 1]:
                a[i] += 1
                changed = True
            elif old > prev and old > a[i + 1]:
                a[i] -= 1
                changed = True
            prev = old
    return a
