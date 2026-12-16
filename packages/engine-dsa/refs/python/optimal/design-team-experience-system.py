from typing import List


def solve(n: int, ops: List["Op"]) -> List[int]:
    parent = list(range(n + 1))
    size = [1] * (n + 1)
    bonus = [0] * (n + 1)
    out = []

    def root(x):
        while parent[x] != x:
            x = parent[x]
        return x

    def value(x):
        total = bonus[x]
        while parent[x] != x:
            x = parent[x]
            total += bonus[x]
        return total

    for o in ops:
        if o.op == 'join':
            a, b = root(o.a1), root(o.a2)
            if a == b:
                continue
            if size[a] > size[b]:
                a, b = b, a
            parent[a] = b
            size[b] += size[a]
            bonus[a] -= bonus[b]
        elif o.op == 'add':
            bonus[root(o.a1)] += o.a2
        else:
            out.append(value(o.a1))
    return out
