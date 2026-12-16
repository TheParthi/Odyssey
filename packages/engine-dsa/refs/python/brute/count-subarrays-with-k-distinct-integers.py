from typing import List


def solve(nums: List[int], k: int, m: int) -> int:
    n = len(nums)
    total = 0
    for l in range(n):
        freq = {}
        at_least_m = 0
        for r in range(l, n):
            v = nums[r]
            freq[v] = freq.get(v, 0) + 1
            if freq[v] == m:
                at_least_m += 1
            if len(freq) > k:
                break
            if len(freq) == k and at_least_m == k:
                total += 1
    return total
