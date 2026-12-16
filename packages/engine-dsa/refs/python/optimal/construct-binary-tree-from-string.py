from typing import Any, List, Optional


def solve(s: str) -> Optional[TreeNode]:
    stack = []
    root = None
    i = 0
    while i < len(s):
        if s[i] == '(':
            i += 1
        elif s[i] == ')':
            stack.pop()
            i += 1
        else:
            j = i + 1
            while j < len(s) and '0' <= s[j] <= '9':
                j += 1
            node = TreeNode(int(s[i:j]))
            parent = stack[-1] if stack else None
            if parent is None:
                root = node
            elif parent.left is None:
                parent.left = node
            else:
                parent.right = node
            stack.append(node)
            i = j
    return root
