from typing import Any, List, Optional

from collections import deque

def solve(tree: Optional[TreeNode]) -> Optional[TreeNode]:
    parts = []
    todo = deque([tree])
    while todo:
        node = todo.popleft()
        if node is None:
            parts.append('#')
        else:
            parts.append(str(node.val))
            todo.append(node.left)
            todo.append(node.right)
    data = ','.join(parts)

    items = data.split(',')
    top = None if items[0] == '#' else TreeNode(int(items[0]))
    wait = deque([top] if top else [])
    nxt = 1
    while wait:
        node = wait.popleft()
        item = items[nxt]
        nxt += 1
        if item != '#':
            node.left = TreeNode(int(item))
            wait.append(node.left)
        item = items[nxt]
        nxt += 1
        if item != '#':
            node.right = TreeNode(int(item))
            wait.append(node.right)
    return top
