from typing import List


def solve(nums: List[int], queries: List[List[int]]) -> int:
    count = [0] * len(nums)
    for l, r in queries:
        for p in range(l - 1, r):
            count[p] += 1
    values = sorted(nums)
    hits = sorted(count)
    total = 0
    for i in range(len(values)):
        total += values[i] * hits[i]
    return total
