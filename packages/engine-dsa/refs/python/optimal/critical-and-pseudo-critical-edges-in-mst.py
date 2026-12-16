from typing import List


def solve(n: int, edges: List[List[int]]) -> List[List[int]]:
    order = sorted(range(len(edges)), key=lambda i: edges[i][2])
    root = list(range(n))

    def find(x):
        while root[x] != x:
            x = root[x]
        return x

    critical, pseudo = [], []
    s = 0
    while s < len(order):
        t = s
        while t < len(order) and edges[order[t]][2] == edges[order[s]][2]:
            t += 1
        group = []
        for k in range(s, t):
            i = order[k]
            a, b = find(edges[i][0]), find(edges[i][1])
            if a != b:
                group.append((i, a, b))
        for i, a, b in group:
            seen = {a}
            stack = [a]
            while stack and b not in seen:
                x = stack.pop()
                for j, c, d in group:
                    if j == i:
                        continue
                    y = d if c == x else (c if d == x else -1)
                    if y != -1 and y not in seen:
                        seen.add(y)
                        stack.append(y)
            (pseudo if b in seen else critical).append(i)
        for _, a, b in group:
            ra, rb = find(a), find(b)
            if ra != rb:
                root[ra] = rb
        s = t
    return [sorted(critical), sorted(pseudo)]
