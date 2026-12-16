import sys
from typing import Any, List, Optional

def solve(stack: List[int]) -> List[int]:
    sys.setrecursionlimit(10000 + 20 * len(stack))

    def insert_sorted(st: List[int], x: int) -> None:
        if not st or st[-1] <= x:
            st.append(x)
            return
        top = st.pop()
        insert_sorted(st, x)
        st.append(top)

    def sort_stack(st: List[int]) -> None:
        if not st:
            return
        x = st.pop()
        sort_stack(st)
        insert_sorted(st, x)

    st = list(stack)
    sort_stack(st)
    return st
