from typing import Any, List, Optional


def solve(nums: List[int]) -> int:
    n = len(nums)

    def sum_of(beats):
        left = [0] * n
        stack = []
        for i in range(n):
            while stack and beats(nums[i], nums[stack[-1]]):
                stack.pop()
            left[i] = i - stack[-1] if stack else i + 1
            stack.append(i)
        stack = []
        total = 0
        for i in range(n - 1, -1, -1):
            while stack and not beats(nums[stack[-1]], nums[i]):
                stack.pop()
            right = stack[-1] - i if stack else n - i
            total += nums[i] * left[i] * right
            stack.append(i)
        return total

    return sum_of(lambda a, b: a > b) - sum_of(lambda a, b: a < b)
