from typing import List


def solve(n: int, ops: List[Op]) -> List[bool]:
    label = list(range(n))
    out = []
    for op in ops:
        la, lb = label[op.a1], label[op.a2]
        if op.op == "same":
            out.append(la == lb)
        elif la != lb:
            for x in range(n):
                if label[x] == lb:
                    label[x] = la
    return out
