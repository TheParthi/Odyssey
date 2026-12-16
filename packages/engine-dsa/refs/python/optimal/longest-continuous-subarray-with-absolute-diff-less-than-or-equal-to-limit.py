from typing import Any, List, Optional

def solve(nums: List[int], limit: int) -> int:
    maxq, minq = [], []
    mh = nh = 0
    left = best = 0
    for right in range(len(nums)):
        while len(maxq) > mh and nums[maxq[-1]] < nums[right]:
            maxq.pop()
        maxq.append(right)
        while len(minq) > nh and nums[minq[-1]] > nums[right]:
            minq.pop()
        minq.append(right)
        while nums[maxq[mh]] - nums[minq[nh]] > limit:
            left += 1
            if maxq[mh] < left:
                mh += 1
            if minq[nh] < left:
                nh += 1
        best = max(best, right - left + 1)
    return best
