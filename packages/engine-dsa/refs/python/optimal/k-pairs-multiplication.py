from typing import List


def solve(nums1: List[int], nums2: List[int], k: int) -> int:
    n, m = len(nums1), len(nums2)
    prev = [[0] * (m + 1) for _ in range(n + 1)]
    for t in range(1, k + 1):
        cur = [[None] * (m + 1) for _ in range(n + 1)]
        for i in range(t, n + 1):
            for j in range(t, m + 1):
                best = prev[i - 1][j - 1] + nums1[i - 1] * nums2[j - 1]
                if cur[i - 1][j] is not None and cur[i - 1][j] > best:
                    best = cur[i - 1][j]
                if cur[i][j - 1] is not None and cur[i][j - 1] > best:
                    best = cur[i][j - 1]
                cur[i][j] = best
        prev = cur
    return prev[n][m]
