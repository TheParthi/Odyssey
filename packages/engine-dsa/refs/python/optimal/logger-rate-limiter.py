from typing import List


def solve(ops: List[Op]) -> List[bool]:
    nxt = {}
    out = []
    for o in ops:
        t, msg = o.a0, o.a1
        if t < nxt.get(msg, 0):
            out.append(False)
        else:
            nxt[msg] = t + 10
            out.append(True)
    return out
