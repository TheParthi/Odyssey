from typing import List


def solve(nums: List[int], target1: int, target2: int) -> int:
    MOD = 1000000007
    n = len(nums)
    pre = [0]
    for i in range(n):
        pre.append(pre[i] ^ nums[i])
    odd = [0] * (n + 1)
    even = [0] * (n + 1)
    even[0] = 1
    for i in range(1, n + 1):
        for j in range(i):
            block = pre[i] ^ pre[j]
            if block == target1:
                odd[i] = (odd[i] + even[j]) % MOD
            elif block == target2:
                even[i] = (even[i] + odd[j]) % MOD
    return (odd[n] + even[n]) % MOD
