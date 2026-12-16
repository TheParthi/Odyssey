from typing import List


def solve(nums: List[int]) -> int:
    st = []
    for i, x in enumerate(nums):
        if not st or x > nums[st[-1]]:
            st.append(i)
    best = 0
    for j in range(len(nums) - 1, -1, -1):
        while st and nums[st[-1]] > nums[j]:
            best = max(best, j - st[-1] + 1)
            st.pop()
    return best
