from typing import List


def solve(nums1: List[int], nums2: List[int], k: int) -> int:
    def pick(a, b, left):
        if left == 0:
            return 0
        best = None
        i = a
        while len(nums1) - i >= left:
            j = b
            while len(nums2) - j >= left:
                here = nums1[i] * nums2[j] + pick(i + 1, j + 1, left - 1)
                if best is None or here > best:
                    best = here
                j += 1
            i += 1
        return best

    return pick(0, 0, k)
