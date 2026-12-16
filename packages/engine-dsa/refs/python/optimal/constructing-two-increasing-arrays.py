from typing import List


def solve(nums1: List[int], nums2: List[int]) -> int:
    m, n = len(nums1), len(nums2)

    def nxt(x, bit):
        return x + 1 if (x + 1) % 2 == bit else x + 2

    f = [[0] * (n + 1) for _ in range(m + 1)]
    for i in range(m + 1):
        for j in range(n + 1):
            if i == 0 and j == 0:
                continue
            if j == 0:
                f[i][j] = nxt(f[i - 1][j], nums1[i - 1])
            elif i == 0:
                f[i][j] = nxt(f[i][j - 1], nums2[j - 1])
            else:
                f[i][j] = min(nxt(f[i - 1][j], nums1[i - 1]), nxt(f[i][j - 1], nums2[j - 1]))
    return f[m][n]
