from typing import Any, List, Optional

def solve(nums: List[int], k: int) -> List[int]:
    out = []
    for s in range(len(nums) - k + 1):
        cnt = {}
        for j in range(s, s + k):
            cnt[nums[j]] = cnt.get(nums[j], 0) + 1
        best = nums[s]
        for v, f in cnt.items():
            if f > cnt[best] or (f == cnt[best] and v < best):
                best = v
        out.append(best)
    return out
