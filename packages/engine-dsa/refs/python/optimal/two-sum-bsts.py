from typing import Optional


def solve(root1: Optional[TreeNode], root2: Optional[TreeNode], target: int) -> bool:
    def inorder(node, out):
        if node is None:
            return
        inorder(node.left, out)
        out.append(node.val)
        inorder(node.right, out)

    a, b = [], []
    inorder(root1, a)
    inorder(root2, b)
    i, j = 0, len(b) - 1
    while i < len(a) and j >= 0:
        s = a[i] + b[j]
        if s == target:
            return True
        if s < target:
            i += 1
        else:
            j -= 1
    return False
