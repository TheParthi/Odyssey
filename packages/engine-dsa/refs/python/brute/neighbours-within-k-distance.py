from typing import List


def solve(nums: List[int], k: int) -> List[int]:
    out: List[int] = []
    for a in nums:
        count = 0
        for b in nums:
            if abs(b - a) <= k:
                count += 1
        out.append(count)
    return out
