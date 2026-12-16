from typing import List


def solve(nums: List[int]) -> int:
    freq = {}
    for x in nums:
        freq[x] = freq.get(x, 0) + 1
    best = best_count = 0
    for x, c in freq.items():
        if c > best_count or (c == best_count and x < best):
            best, best_count = x, c
    return best
