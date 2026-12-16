from typing import List


def solve(nums: List[int], limit: int) -> int:
    top = max(nums)
    for d in range(1, top):
        total = 0
        for v in nums:
            total += -(-v // d)
        if total <= limit:
            return d
    return top
