from typing import List


def solve(n: int, p: List[int]) -> str:
    for v in range(1, n + 1):
        kids = 0
        leaf_kids = 0
        for c in range(2, n + 1):
            if p[c - 2] != v:
                continue
            kids += 1
            is_leaf = True
            for d in range(2, n + 1):
                if p[d - 2] == c:
                    is_leaf = False
            if is_leaf:
                leaf_kids += 1
        if kids > 0 and leaf_kids < 3:
            return 'No'
    return 'Yes'
