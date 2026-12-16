from typing import List


def solve(nums: List[int], queries: List[List[int]]) -> int:
    n = len(nums)
    diff = [0] * (n + 1)
    for l, r in queries:
        diff[l - 1] += 1
        diff[r] -= 1
    hits = []
    running = 0
    for p in range(n):
        running += diff[p]
        hits.append(running)
    hits.sort()
    values = sorted(nums)
    return sum(values[i] * hits[i] for i in range(n))
