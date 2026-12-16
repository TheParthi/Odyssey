from typing import List


def solve(nums: List[int]) -> int:
    no_op = nums[0]
    with_op = nums[0] * nums[0]
    best = with_op
    for x in nums[1:]:
        with_op = max(with_op + x, max(no_op, 0) + x * x)
        no_op = max(no_op, 0) + x
        best = max(best, with_op)
    return best
