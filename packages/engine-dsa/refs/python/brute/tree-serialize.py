from typing import Any, List, Optional

def solve(tree: Optional[TreeNode]) -> Optional[TreeNode]:
    parts = []

    def write(node):
        if node is None:
            parts.append('#')
            return
        parts.append(str(node.val))
        write(node.left)
        write(node.right)

    write(tree)
    items = ','.join(parts).split(',')
    nxt = 0

    def read():
        nonlocal nxt
        item = items[nxt]
        nxt += 1
        if item == '#':
            return None
        node = TreeNode(int(item))
        node.left = read()
        node.right = read()
        return node

    return read()
