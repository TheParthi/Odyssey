from typing import Any, List, Optional

def solve(tree: Optional[TreeNode], k: int) -> bool:
    low, high = [], []

    def push_side(stack, node, side):
        while node:
            stack.append(node)
            node = getattr(node, side)

    def step(stack, side, other):
        node = stack.pop()
        push_side(stack, getattr(node, other), side)
        return node

    push_side(low, tree, 'left')
    push_side(high, tree, 'right')
    a = step(low, 'left', 'right')
    b = step(high, 'right', 'left')
    while a.val < b.val:
        total = a.val + b.val
        if total == k:
            return True
        if total < k:
            a = step(low, 'left', 'right')
        else:
            b = step(high, 'right', 'left')
    return False
