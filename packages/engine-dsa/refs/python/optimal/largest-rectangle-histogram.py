from typing import Any, List, Optional


def solve(heights: List[int]) -> int:
    n = len(heights)
    st = []
    best = 0
    for i in range(n + 1):
        h = 0 if i == n else heights[i]
        while st and heights[st[-1]] >= h:
            t = st.pop()
            left = st[-1] if st else -1
            best = max(best, heights[t] * (i - left - 1))
        st.append(i)
    return best
