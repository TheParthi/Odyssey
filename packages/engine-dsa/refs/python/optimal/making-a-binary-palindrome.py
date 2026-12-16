from typing import List


def solve(nums: List[int]) -> List[int]:
    bits = max(nums).bit_length() or 1
    limit = 2 ** ((bits + 1) // 2)
    pals = []
    for h in range(1, limit):
        b = bin(h)[2:]
        r = b[::-1]
        pals.append(int(b + r, 2))
        pals.append(int(b + r[1:], 2))
    pals.sort()
    ans = []
    for x in nums:
        lo, hi = 0, len(pals) - 1
        while lo < hi:
            mid = (lo + hi) >> 1
            if pals[mid] < x:
                lo = mid + 1
            else:
                hi = mid
        above = pals[lo] - x
        below = x - pals[lo - 1] if lo > 0 else above
        ans.append(min(above, below))
    return ans
