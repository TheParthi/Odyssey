from typing import List


def solve(nums: List[int], k: int) -> List[int]:
    out = []
    for s in range(0, len(nums) - k + 1):
        left, right = s + k, s - 1
        st = []
        for i in range(s, s + k):
            while st and nums[st[-1]] > nums[i]:
                left = min(left, st.pop())
            st.append(i)
        st = []
        for i in range(s + k - 1, s - 1, -1):
            while st and nums[st[-1]] < nums[i]:
                right = max(right, st.pop())
            st.append(i)
        out.append(right - left + 1 if right > left else 0)
    return out
