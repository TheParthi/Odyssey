from typing import Any, List, Optional

def solve(tree: Optional[TreeNode]) -> List[List[int]]:
    pre, ino, post = [], [], []

    def preorder(n):
        if n is None:
            return
        pre.append(n.val)
        preorder(n.left)
        preorder(n.right)

    def inorder(n):
        if n is None:
            return
        inorder(n.left)
        ino.append(n.val)
        inorder(n.right)

    def postorder(n):
        if n is None:
            return
        postorder(n.left)
        postorder(n.right)
        post.append(n.val)

    preorder(tree)
    inorder(tree)
    postorder(tree)
    return [ino, pre, post]
