from typing import List


def solve(nums: List[int]) -> List[int]:
    n = len(nums)
    ans = [-1] * n
    st = []
    for i in range(n + 1):
        while st and (i == n or nums[i] <= nums[st[-1]]):
            top = st.pop()
            left = st[-1] if st else -1
            span = i - left - 1
            ans[span - 1] = max(ans[span - 1], nums[top])
        if i < n:
            st.append(i)
    for k in range(n - 2, -1, -1):
        ans[k] = max(ans[k], ans[k + 1])
    return ans
