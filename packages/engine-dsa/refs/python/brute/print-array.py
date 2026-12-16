from typing import Any, List, Optional


def solve(nums: List[int]) -> str:
    text = ''
    for i in range(len(nums)):
        if i > 0:
            text = text + ' '
        text = text + str(nums[i])
    return text
