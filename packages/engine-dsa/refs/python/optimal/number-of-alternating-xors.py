from typing import List


def solve(nums: List[int], target1: int, target2: int) -> int:
    MOD = 1000000007
    need_one = {0: 1}
    need_two = {}
    pre = 0
    end_one = end_two = 0
    for x in nums:
        pre ^= x
        end_one = need_one.get(pre ^ target1, 0)
        end_two = need_two.get(pre ^ target2, 0)
        need_two[pre] = (need_two.get(pre, 0) + end_one) % MOD
        need_one[pre] = (need_one.get(pre, 0) + end_two) % MOD
    return (end_one + end_two) % MOD
