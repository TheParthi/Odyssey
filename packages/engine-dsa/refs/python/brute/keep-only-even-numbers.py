from typing import List


def solve(nums: List[int]) -> List[int]:
    arr = list(nums)
    i = 0
    while i < len(arr):
        if arr[i] % 2 != 0:
            del arr[i]
        else:
            i += 1
    return arr
