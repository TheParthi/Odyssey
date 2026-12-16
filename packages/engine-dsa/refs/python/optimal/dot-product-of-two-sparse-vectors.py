from typing import List


class SparseVector:
    def __init__(self, nums: List[int]) -> None:
        self.pairs = [(i, x) for i, x in enumerate(nums) if x != 0]

    def dot_product(self, vec: 'SparseVector') -> int:
        p, q = self.pairs, vec.pairs
        i = j = 0
        total = 0
        while i < len(p) and j < len(q):
            if p[i][0] == q[j][0]:
                total += p[i][1] * q[j][1]
                i += 1
                j += 1
            elif p[i][0] < q[j][0]:
                i += 1
            else:
                j += 1
        return total


def solve(nums1: List[int], nums2: List[int]) -> int:
    return SparseVector(nums1).dot_product(SparseVector(nums2))
