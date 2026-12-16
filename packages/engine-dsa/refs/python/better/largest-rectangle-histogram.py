from typing import Any, List, Optional

def solve(heights: List[int]) -> int:
    n = len(heights)
    left = [-1] * n
    right = [n] * n
    st = []
    for i in range(n):
        while st and heights[st[-1]] >= heights[i]:
            st.pop()
        if st:
            left[i] = st[-1]
        st.append(i)
    st = []
    for i in range(n - 1, -1, -1):
        while st and heights[st[-1]] >= heights[i]:
            st.pop()
        if st:
            right[i] = st[-1]
        st.append(i)
    best = 0
    for i in range(n):
        best = max(best, heights[i] * (right[i] - left[i] - 1))
    return best
