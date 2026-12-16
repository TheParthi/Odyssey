from typing import Any, List, Optional


def solve(nums: List[int]) -> int:
    n = len(nums)

    def c2(k):
        return k * (k - 1) // 2

    left = {}
    right = {}
    for x in nums:
        right[x] = right.get(x, 0) + 1
    count = 0
    for i in range(n):
        v = nums[i]
        right[v] -= 1
        lv = left.get(v, 0)
        rv = right[v]
        ln = i - lv
        rn = n - 1 - i - rv
        at_least_two = c2(i) * c2(n - 1 - i) - c2(ln) * c2(rn) - lv * ln * c2(rn) - c2(ln) * rv * rn
        pairs_r = c2(rn)
        for u, k in right.items():
            if u != v:
                pairs_r -= c2(k)
        pairs_l = c2(ln)
        for u, k in left.items():
            if u != v:
                pairs_l -= c2(k)
        one_more = 0
        for u, k in left.items():
            if u != v:
                ru = right.get(u, 0)
                one_more += lv * k * (pairs_r - ru * (rn - ru))
        for u, k in right.items():
            if u != v:
                lu = left.get(u, 0)
                one_more += rv * k * (pairs_l - lu * (ln - lu))
        count += at_least_two + one_more
        left[v] = lv + 1
    return count % 1000000007
