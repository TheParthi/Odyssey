from typing import List


def solve(n: int, p: List[int]) -> str:
    kids = [0] * (n + 1)
    leaf_kids = [0] * (n + 1)
    for c in range(2, n + 1):
        kids[p[c - 2]] += 1
    for c in range(2, n + 1):
        if kids[c] == 0:
            leaf_kids[p[c - 2]] += 1
    for v in range(1, n + 1):
        if kids[v] > 0 and leaf_kids[v] < 3:
            return 'No'
    return 'Yes'
