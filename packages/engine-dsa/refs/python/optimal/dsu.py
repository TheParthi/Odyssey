from typing import List


def solve(n: int, ops: List[Op]) -> List[bool]:
    parent = list(range(n))
    size = [1] * n

    def find(x):
        while parent[x] != x:
            parent[x] = parent[parent[x]]
            x = parent[x]
        return x

    out = []
    for op in ops:
        ra, rb = find(op.a1), find(op.a2)
        if op.op == "same":
            out.append(ra == rb)
        elif ra != rb:
            if size[ra] < size[rb]:
                ra, rb = rb, ra
            parent[rb] = ra
            size[ra] += size[rb]
    return out
