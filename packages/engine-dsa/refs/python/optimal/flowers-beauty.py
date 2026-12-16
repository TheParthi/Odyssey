from typing import List


def solve(nums: List[int]) -> List[int]:
    freq = {}
    lo = hi = nums[0]
    for x in nums:
        freq[x] = freq.get(x, 0) + 1
        lo = min(lo, x)
        hi = max(hi, x)
    n = len(nums)
    if lo == hi:
        return [0, n * (n - 1) // 2]
    return [hi - lo, freq[lo] * freq[hi]]
