from typing import List


def solve(nums: List[int]) -> List[int]:
    stack = []
    for v in nums:
        stack.append(v)
        while len(stack) >= 2 and stack[-1] == stack[-2]:
            top = stack.pop()
            stack[-1] += top
    return stack
