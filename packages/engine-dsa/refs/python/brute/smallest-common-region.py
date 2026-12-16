from typing import Any, List, Optional


def solve(regions: List[List[str]], region1: str, region2: str) -> str:
    parent = {}
    for row in regions:
        for k in range(1, len(row)):
            parent[row[k]] = row[0]
    a = region1
    answer = ''
    while answer == '':
        b = region2
        while b is not None and b != a:
            b = parent.get(b)
        if b == a:
            answer = a
        a = parent.get(a)
    return answer
