from typing import List


def solve(nums: List[int]) -> int:
    n = len(nums)
    best = n
    for mask in range(1 << n):
        after = [0 if (mask >> i) & 1 else x for i, x in enumerate(nums)]
        changed = sum(1 for i, x in enumerate(nums) if (mask >> i) & 1 and x == 1)
        if changed >= best:
            continue
        calm = True
        for i in range(1, n - 1):
            if after[i] == 0 and after[i - 1] == 1 and after[i + 1] == 1:
                calm = False
                break
        if calm:
            best = changed
    return best
