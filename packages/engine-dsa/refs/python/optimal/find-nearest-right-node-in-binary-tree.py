from typing import Any, List, Optional


def solve(root: Optional[TreeNode], u: int) -> Optional[int]:
    goal = -1
    answer = None
    done = False

    def visit(node, depth):
        nonlocal goal, answer, done
        if node is None or done:
            return
        if depth == goal:
            answer = node.val
            done = True
            return
        if node.val == u:
            goal = depth
        visit(node.left, depth + 1)
        visit(node.right, depth + 1)

    visit(root, 0)
    return answer
