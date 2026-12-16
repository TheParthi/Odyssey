from typing import List


def solve(nums: List[int], k: int) -> int:
    total = 0
    for i in range(len(nums)):
        seen = set()
        for j in range(i, len(nums)):
            seen.add(nums[j])
            if len(seen) > k:
                break
            if len(seen) == k:
                total += 1
    return total
