from typing import List


def solve(stack: List[int]) -> List[int]:
    st = list(stack)
    held = []
    while st:
        held.append(st.pop())
    for x in held:
        st.append(x)
    return st
