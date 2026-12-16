from typing import List


def solve(nums: List[int]) -> int:
    n = len(nums)

    def c2(k):
        return k * (k - 1) // 2

    left = {}
    right = {}
    for x in nums:
        right[x] = right.get(x, 0) + 1
    ll = lr = llr = lrr = 0
    rr = sum(x * x for x in right.values())
    count = 0
    for i, v in enumerate(nums):
        lv = left.get(v, 0)
        rv = right[v] - 1
        ll -= lv * lv
        rr -= (rv + 1) ** 2
        lr -= lv * (rv + 1)
        llr -= lv * lv * (rv + 1)
        lrr -= lv * (rv + 1) ** 2
        ln = i - lv
        rn = n - 1 - i - rv
        at_least_two = c2(i) * c2(n - 1 - i) - c2(ln) * c2(rn) - lv * ln * c2(rn) - c2(ln) * rv * rn
        pairs_r = c2(rn) - (rr - rn) // 2
        pairs_l = c2(ln) - (ll - ln) // 2
        from_left = lv * (pairs_r * ln - rn * lr + lrr)
        from_right = rv * (pairs_l * rn - ln * lr + llr)
        count += at_least_two + from_left + from_right
        left[v] = lv + 1
        right[v] = rv
        ll += (lv + 1) ** 2
        rr += rv * rv
        lr += (lv + 1) * rv
        llr += (lv + 1) ** 2 * rv
        lrr += (lv + 1) * rv * rv
    return count % 1000000007
