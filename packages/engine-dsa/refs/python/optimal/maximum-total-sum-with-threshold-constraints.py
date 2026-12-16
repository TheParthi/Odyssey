from typing import List


def solve(nums: List[int], threshold: List[int]) -> int:
    n = len(nums)
    count = [0] * (n + 2)
    for t in threshold:
        count[t] += 1
    opened, stop = 0, 1
    while stop <= n:
        opened += count[stop]
        if opened < stop:
            break
        stop += 1
    return sum(nums[i] for i in range(n) if threshold[i] <= stop)
