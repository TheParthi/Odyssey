from typing import List


def solve(names: List[str]) -> str:
    adj = [[] for _ in range(26)]
    indeg = [0] * 26
    for i in range(len(names)):
        for j in range(i + 1, len(names)):
            a, b = names[i], names[j]
            p = 0
            while p < len(a) and p < len(b) and a[p] == b[p]:
                p += 1
            if p == len(b):
                return ""
            if p < len(a):
                x, y = ord(a[p]) - 97, ord(b[p]) - 97
                adj[x].append(y)
                indeg[y] += 1
    left = list(range(26))
    order = []
    while left:
        at = -1
        for k in range(len(left)):
            if indeg[left[k]] == 0:
                at = k
                break
        if at == -1:
            return ""
        pick = left.pop(at)
        order.append(chr(97 + pick))
        for y in adj[pick]:
            indeg[y] -= 1
    return "".join(order)
