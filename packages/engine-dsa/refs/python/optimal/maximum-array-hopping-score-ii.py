from typing import List


def solve(nums: List[int]) -> int:
    stack = []
    for i in range(1, len(nums)):
        while stack and nums[stack[-1]] <= nums[i]:
            stack.pop()
        stack.append(i)
    score = 0
    frm = 0
    for to in stack:
        score += (to - frm) * nums[to]
        frm = to
    return score
