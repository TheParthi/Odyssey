from typing import List


def solve(nums: List[int]) -> List[int]:
    largest = nums[0]
    smallest = nums[0]
    for i in range(len(nums)):
        beaten = False
        undercut = False
        for j in range(len(nums)):
            if nums[j] > nums[i]:
                beaten = True
            if nums[j] < nums[i]:
                undercut = True
        if not beaten:
            largest = nums[i]
        if not undercut:
            smallest = nums[i]
    return [largest, smallest]
