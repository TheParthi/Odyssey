from typing import List


def solve(nums: List[int], queries: List[List[int]]) -> List[int]:
    n = len(nums)
    ans: List[int] = []
    for time, index in queries:
        arr = nums[:]
        shrinking = True
        for _ in range(1, time + 1):
            if shrinking:
                if arr:
                    arr.pop(0)
            else:
                arr.append(nums[len(arr)])
            if len(arr) == 0:
                shrinking = False
            elif len(arr) == n:
                shrinking = True
        ans.append(arr[index] if index < len(arr) else -1)
    return ans
