from typing import List


def solve(n: int, ops: List["Op"]) -> List[int]:
    team = list(range(n + 1))
    xp = [0] * (n + 1)
    out = []
    for o in ops:
        if o.op == 'join':
            frm, to = team[o.a1], team[o.a2]
            for p in range(1, n + 1):
                if team[p] == frm:
                    team[p] = to
        elif o.op == 'add':
            label = team[o.a1]
            for p in range(1, n + 1):
                if team[p] == label:
                    xp[p] += o.a2
        else:
            out.append(xp[o.a1])
    return out
