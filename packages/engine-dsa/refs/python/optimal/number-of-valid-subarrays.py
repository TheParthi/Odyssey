from typing import List


def solve(nums: List[int]) -> int:
    n = len(nums)
    st = []
    count = 0
    for i in range(n - 1, -1, -1):
        while st and nums[st[-1]] >= nums[i]:
            st.pop()
        count += (st[-1] if st else n) - i
        st.append(i)
    return count
