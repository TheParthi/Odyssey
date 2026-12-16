from typing import List


def solve(n: int, connections: List[List[int]]) -> int:
    m = len(connections)
    best = -1
    for mask in range(1 << m):
        if bin(mask).count('1') != n - 1:
            continue
        label = list(range(n))
        total = 0
        pieces = n
        for e in range(m):
            if (mask >> e) & 1:
                a, b, c = connections[e]
                total += c
                if label[a] != label[b]:
                    old = label[b]
                    new = label[a]
                    label = [new if x == old else x for x in label]
                    pieces -= 1
        if pieces == 1 and (best == -1 or total < best):
            best = total
    return best
