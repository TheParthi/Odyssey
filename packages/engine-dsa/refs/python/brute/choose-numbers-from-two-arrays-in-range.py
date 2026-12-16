from typing import List


def solve(nums1: List[int], nums2: List[int]) -> int:
    MOD = 1000000007
    n = len(nums1)
    state = [0]

    def go(i: int, diff: int) -> None:
        if i == n:
            return
        for d in (nums1[i], -nums2[i]):
            if diff + d == 0:
                state[0] = (state[0] + 1) % MOD
            go(i + 1, diff + d)

    for l in range(n):
        go(l, 0)
    return state[0]
