from typing import List


def solve(n: int, ops: List["Op"]) -> List[int]:
    boss = [0] * (n + 1)
    out = []
    for o in ops:
        if o.op == 'join':
            boss[o.a1] = o.a2
        else:
            c, steps = o.a1, 0
            while boss[c] != 0:
                c = boss[c]
                steps += 1
            out.append(steps)
    return out
