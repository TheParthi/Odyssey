from typing import List


def solve(nums1: List[int], nums2: List[int]) -> int:
    MOD = 1000000007
    ways = {}
    count = 0
    for a, b in zip(nums1, nums2):
        ways[0] = (ways.get(0, 0) + 1) % MOD
        nxt = {}
        for diff, c in ways.items():
            nxt[diff + a] = (nxt.get(diff + a, 0) + c) % MOD
            nxt[diff - b] = (nxt.get(diff - b, 0) + c) % MOD
        ways = nxt
        count = (count + ways.get(0, 0)) % MOD
    return count
