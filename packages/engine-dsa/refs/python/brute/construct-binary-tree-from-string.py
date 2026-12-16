import sys
from typing import Optional


def solve(s: str) -> Optional[TreeNode]:
    sys.setrecursionlimit(100000)

    def build(text):
        if len(text) == 0:
            return None
        i = 0
        while i < len(text) and text[i] != "(":
            i += 1
        node = TreeNode(int(text[:i]))
        if i == len(text):
            return node
        depth = 1
        j = i + 1
        while depth > 0:
            if text[j] == "(":
                depth += 1
            elif text[j] == ")":
                depth -= 1
            j += 1
        node.left = build(text[i + 1:j - 1])
        if j < len(text):
            node.right = build(text[j + 1:len(text) - 1])
        return node

    return build(s)
