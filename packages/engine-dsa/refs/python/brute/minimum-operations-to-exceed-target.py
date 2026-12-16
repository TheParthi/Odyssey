from typing import List


def solve(nums: List[int], target: int) -> int:
    a = list(nums)
    ops = 0
    while len(a) >= 2:
        m = 0
        for j in range(1, len(a)):
            if a[j] < a[m]:
                m = j
        if a[m] >= target:
            return ops
        x = a.pop(m)
        m = 0
        for j in range(1, len(a)):
            if a[j] < a[m]:
                m = j
        y = a.pop(m)
        a.append(2 * x + y)
        ops += 1
    if a[0] >= target:
        return ops
    return -1
