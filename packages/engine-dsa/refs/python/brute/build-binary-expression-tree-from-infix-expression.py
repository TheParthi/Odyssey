import sys
from typing import Optional


def solve(s: str) -> Optional[TreeNode]:
    sys.setrecursionlimit(10000)

    def build(lo, hi):
        if lo == hi:
            return TreeNode(s[lo])
        depth = 0
        cut = -1
        for k in range(lo, hi + 1):
            c = s[k]
            if c == '(':
                depth += 1
            elif c == ')':
                depth -= 1
            elif depth == 0 and (c == '+' or c == '-'):
                cut = k
            elif depth == 0 and (c == '*' or c == '/') and (cut == -1 or s[cut] == '*' or s[cut] == '/'):
                cut = k
        if cut == -1:
            return build(lo + 1, hi - 1)
        return TreeNode(s[cut], build(lo, cut - 1), build(cut + 1, hi))

    if len(s) == 0:
        return None
    return build(0, len(s) - 1)
