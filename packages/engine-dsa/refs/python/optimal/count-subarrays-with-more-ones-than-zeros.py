from typing import List


def solve(nums: List[int]) -> int:
    MOD = 1000000007
    n = len(nums)
    size = 2 * n + 2
    tree = [0] * size
    prefix = n + 1
    count = 0
    k = prefix
    while k < size:
        tree[k] += 1
        k += k & -k
    for x in nums:
        prefix += 1 if x == 1 else -1
        less = 0
        k = prefix - 1
        while k > 0:
            less += tree[k]
            k -= k & -k
        count = (count + less) % MOD
        k = prefix
        while k < size:
            tree[k] += 1
            k += k & -k
    return count
