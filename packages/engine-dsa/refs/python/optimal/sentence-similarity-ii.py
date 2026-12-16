from typing import List


def solve(sentence1: List[str], sentence2: List[str], similarPairs: List[List[str]]) -> bool:
    if len(sentence1) != len(sentence2):
        return False
    parent = {}
    size = {}

    def find(x):
        while x in parent:
            x = parent[x]
        return x

    for x, y in similarPairs:
        rx, ry = find(x), find(y)
        if rx == ry:
            continue
        if size.get(rx, 1) < size.get(ry, 1):
            rx, ry = ry, rx
        parent[ry] = rx
        size[rx] = size.get(rx, 1) + size.get(ry, 1)
    return all(find(a) == find(b) for a, b in zip(sentence1, sentence2))
