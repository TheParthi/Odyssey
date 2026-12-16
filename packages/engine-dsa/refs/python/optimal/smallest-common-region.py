from typing import List


def solve(regions: List[List[str]], region1: str, region2: str) -> str:
    parent = {}
    for row in regions:
        for k in row[1:]:
            parent[k] = row[0]
    seen = set()
    a = region1
    while a is not None:
        seen.add(a)
        a = parent.get(a)
    b = region2
    while b not in seen:
        b = parent[b]
    return b
