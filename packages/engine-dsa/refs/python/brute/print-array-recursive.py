from typing import Any, List, Optional

def solve(nums: List[int]) -> str:
    def grow(i, text):
        if i == len(nums):
            return text
        nxt = str(nums[0]) if i == 0 else text + ' ' + str(nums[i])
        return grow(i + 1, nxt)

    return grow(0, '')
