from typing import List


def solve(nums: List[int]) -> List[int]:
    ans = [-1] * len(nums)
    st = []
    for i in range(len(nums) - 1, -1, -1):
        while st and st[-1] <= nums[i]:
            st.pop()
        if st:
            ans[i] = st[-1]
        st.append(nums[i])
    return ans
