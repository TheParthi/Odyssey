from typing import List


def solve(n: int, ops: List["Op"]) -> List[int]:
    nxt = list(range(n + 2))

    def find(x):
        root = x
        while nxt[root] != root:
            root = nxt[root]
        while nxt[x] != root:
            up = nxt[x]
            nxt[x] = root
            x = up
        return root

    out = []
    for o in ops:
        if o.op == 'leave':
            nxt[o.a1] = o.a1 + 1
        else:
            y = find(o.a1)
            out.append(-1 if y > n else y)
    return out
