import sys
from typing import Any, List, Optional

def solve(stack: List[int]) -> List[int]:
    sys.setrecursionlimit(max(10000, 4 * len(stack) + 100))
    st = stack[:]

    def insert_at_bottom(x: int) -> None:
        if not st:
            st.append(x)
            return
        top = st.pop()
        insert_at_bottom(x)
        st.append(top)

    def reverse() -> None:
        if not st:
            return
        top = st.pop()
        reverse()
        insert_at_bottom(top)

    reverse()
    return st
