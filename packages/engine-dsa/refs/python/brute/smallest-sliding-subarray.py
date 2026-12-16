from typing import Any, List, Optional

def solve(nums: List[int], k: int) -> List[int]:
    out = []
    for s in range(0, len(nums) - k + 1):
        win = nums[s : s + k]
        ordered = sorted(win)
        left = 0
        while left < k and win[left] == ordered[left]:
            left += 1
        if left == k:
            out.append(0)
            continue
        right = k - 1
        while win[right] == ordered[right]:
            right -= 1
        out.append(right - left + 1)
    return out
