from typing import List


def solve(count: List[int], upgrade: List[int], sell: List[int], money: List[int]) -> List[int]:
    ans: List[int] = []
    for i in range(len(count)):
        lo = 0
        hi = count[i]
        while lo < hi:
            mid = (lo + hi + 1) // 2
            if mid * upgrade[i] <= money[i] + (count[i] - mid) * sell[i]:
                lo = mid
            else:
                hi = mid - 1
        ans.append(lo)
    return ans
