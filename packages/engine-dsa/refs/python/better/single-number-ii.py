from typing import List


def solve(nums: List[int]) -> int:
    ans = 0
    for b in range(32):
        cnt = 0
        for v in nums:
            if (v >> b) & 1:
                cnt += 1
        if cnt % 3 == 1:
            ans |= 1 << b
    # Read the 32 bits as a signed integer, as JS and Java do.
    return ans - (1 << 32) if ans >= 1 << 31 else ans
