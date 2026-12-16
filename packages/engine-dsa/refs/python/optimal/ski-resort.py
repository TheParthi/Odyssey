from typing import List


def solve(nums: List[int], k: int, q: int) -> int:
    count = run = 0
    for x in nums:
        run = run + 1 if x <= q else 0
        if run >= k:
            count += run - k + 1
    return count
