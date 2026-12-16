from typing import Any, List, Optional

def solve(ops: List[Op]) -> List[int]:
    times = []
    out = []
    for o in ops:
        if o.op == "hit":
            times.append(o.a1)
        else:
            count = 0
            for s in times:
                if s > o.a1 - 300:
                    count += 1
            out.append(count)
    return out
