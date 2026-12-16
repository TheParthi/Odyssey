import sys
from typing import Optional


def solve(root: Optional[TreeNode], result: bool) -> int:
    sys.setrecursionlimit(10000)
    leaves = []
    slot = {}

    def collect(node):
        if node is None:
            return
        if node.val <= 1:
            slot[id(node)] = len(leaves)
            leaves.append(node)
        collect(node.left)
        collect(node.right)

    mask = 0

    def evaluate(node):
        if node.val <= 1:
            return (node.val ^ ((mask >> slot[id(node)]) & 1)) == 1
        if node.val == 5:
            return not evaluate(node.right if node.left is None else node.left)
        a = evaluate(node.left)
        b = evaluate(node.right)
        if node.val == 2:
            return a or b
        if node.val == 3:
            return a and b
        return a != b

    collect(root)
    best = None
    for mask in range(1 << len(leaves)):
        flips = bin(mask).count('1')
        if evaluate(root) == result and (best is None or flips < best):
            best = flips
    return best
