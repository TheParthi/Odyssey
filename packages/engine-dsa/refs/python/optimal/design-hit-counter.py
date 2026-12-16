from collections import deque
from typing import List


def solve(ops: List["Op"]) -> List[int]:
    times = deque()
    out = []
    for o in ops:
        if o.op == "hit":
            times.append(o.a1)
        else:
            while times and times[0] <= o.a1 - 300:
                times.popleft()
            out.append(len(times))
    return out
