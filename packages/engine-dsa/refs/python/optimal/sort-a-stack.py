from typing import List


def solve(stack: List[int]) -> List[int]:
    st = list(stack)
    tmp = []
    while st:
        x = st.pop()
        while tmp and tmp[-1] < x:
            st.append(tmp.pop())
        tmp.append(x)
    while tmp:
        st.append(tmp.pop())
    return st
