from typing import List


class SparseVectorBrute:
    def __init__(self, nums: List[int]):
        self.nums = nums

    def dot_product(self, vec: 'SparseVectorBrute') -> int:
        total = 0
        for i in range(len(self.nums)):
            total += self.nums[i] * vec.nums[i]
        return total


def solve(nums1: List[int], nums2: List[int]) -> int:
    return SparseVectorBrute(nums1).dot_product(SparseVectorBrute(nums2))
