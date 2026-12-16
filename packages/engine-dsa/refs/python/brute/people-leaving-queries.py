from typing import List


def solve(n: int, ops: List["Op"]) -> List[int]:
    gone = [False] * (n + 1)
    out = []
    for o in ops:
        if o.op == 'leave':
            gone[o.a1] = True
        else:
            found = -1
            for y in range(o.a1, n + 1):
                if not gone[y]:
                    found = y
                    break
            out.append(found)
    return out
