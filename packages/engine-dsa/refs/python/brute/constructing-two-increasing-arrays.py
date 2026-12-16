from typing import List


def solve(nums1: List[int], nums2: List[int]) -> int:
    m, n = len(nums1), len(nums2)

    def nxt(x, bit):
        return x + 1 if (x + 1) % 2 == bit else x + 2

    def go(i: int, j: int, last: int) -> int:
        if i == m and j == n:
            return last
        best = 1000000
        if i < m:
            best = min(best, go(i + 1, j, nxt(last, nums1[i])))
        if j < n:
            best = min(best, go(i, j + 1, nxt(last, nums2[j])))
        return best

    return go(0, 0, 0)
