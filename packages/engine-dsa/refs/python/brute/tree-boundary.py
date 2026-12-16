from typing import Any, List, Optional

def solve(tree: Optional[TreeNode]) -> List[int]:
    if tree is None:
        return []
    is_leaf = lambda n: n.left is None and n.right is None
    left_edge = []
    cur = tree.left
    while cur is not None:
        left_edge.append(cur)
        cur = cur.left if cur.left is not None else cur.right
    leaf_list = []
    stack = [tree]
    while stack:
        node = stack.pop()
        if is_leaf(node):
            leaf_list.append(node)
        if node.right is not None:
            stack.append(node.right)
        if node.left is not None:
            stack.append(node.left)
    right_edge = []
    cur = tree.right
    while cur is not None:
        right_edge.append(cur)
        cur = cur.right if cur.right is not None else cur.left
    seen = set()
    out = []
    for node in [tree] + left_edge + leaf_list + right_edge[::-1]:
        if id(node) in seen:
            continue
        seen.add(id(node))
        out.append(node.val)
    return out
