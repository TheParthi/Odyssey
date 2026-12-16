from typing import List


class SparseVectorBetter:
    def __init__(self, nums: List[int]):
        self.map = {i: x for i, x in enumerate(nums) if x != 0}

    def dot_product(self, vec: 'SparseVectorBetter') -> int:
        small, large = self.map, vec.map
        if len(small) > len(large):
            small, large = large, small
        total = 0
        for i, x in small.items():
            if i in large:
                total += x * large[i]
        return total


def solve(nums1: List[int], nums2: List[int]) -> int:
    return SparseVectorBetter(nums1).dot_product(SparseVectorBetter(nums2))
