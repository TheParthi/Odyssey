from typing import Any, List, Optional


def solve(prices: List[int]) -> List[int]:
    span = []
    st = []
    for i, p in enumerate(prices):
        while st and prices[st[-1]] <= p:
            st.pop()
        span.append(i + 1 if not st else i - st[-1])
        st.append(i)
    return span
