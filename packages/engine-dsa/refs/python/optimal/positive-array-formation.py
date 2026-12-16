from typing import List


def solve(nums: List[int]) -> int:
    pre = [0]
    for x in nums:
        pre.append(pre[-1] + x)
    ops = 0
    start = 0
    max_pre = None
    for i in range(2, len(nums)):
        if i - 2 >= start:
            max_pre = pre[i - 2] if max_pre is None else max(max_pre, pre[i - 2])
        if max_pre is not None and max_pre >= pre[i + 1]:
            ops += 1
            start = i + 1
            max_pre = None
    return ops
