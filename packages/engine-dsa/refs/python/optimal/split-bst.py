from typing import List, Optional


def solve(root: Optional[TreeNode], target: int) -> List[List[Optional[int]]]:
    def split(node):
        if node is None:
            return None, None
        if node.val <= target:
            low, high = split(node.right)
            node.right = low
            return node, high
        low, high = split(node.left)
        node.left = high
        return low, node

    def levels(top):
        out = []
        queue = [top]
        i = 0
        while i < len(queue):
            cur = queue[i]
            i += 1
            out.append(None if cur is None else cur.val)
            if cur is not None:
                queue.append(cur.left)
                queue.append(cur.right)
        while out and out[-1] is None:
            out.pop()
        return out

    small, big = split(root)
    return [levels(small), levels(big)]
