from typing import Any, List, Optional

class _N:
    __slots__ = ('key', 'left', 'right')
    def __init__(self, k):
        self.key = k
        self.left = None
        self.right = None

def _find(node, k):
    cur = node
    while cur is not None and cur.key != k:
        cur = cur.left if k < cur.key else cur.right
    return cur is not None

def _insert(node, k):
    fresh = _N(k)
    if node is None:
        return fresh
    parent, cur = None, node
    while cur is not None:
        parent = cur
        cur = cur.left if k < cur.key else cur.right
    if k < parent.key:
        parent.left = fresh
    else:
        parent.right = fresh
    return node

def _remove(node, k):
    parent, cur = None, node
    while cur.key != k:
        parent = cur
        cur = cur.left if k < cur.key else cur.right
    if cur.left is not None and cur.right is not None:
        sp, s = cur, cur.right
        while s.left is not None:
            sp, s = s, s.left
        cur.key = s.key
        parent, cur = sp, s
    child = cur.left if cur.left is not None else cur.right
    if parent is None:
        return child
    if parent.left is cur:
        parent.left = child
    else:
        parent.right = child
    return node

def solve(keys: List[int], updates: List[List[int]]) -> str:
    root = None
    for k in keys:
        root = _insert(root, k)
    out = []
    for a, b in updates:
        if not _find(root, a):
            out.append('NOT FOUND')
        elif a != b and _find(root, b):
            out.append('EXISTS')
        elif a != b:
            root = _insert(_remove(root, a), b)
    ino, pre = [], []
    stack, node = [], root
    while node is not None or stack:
        while node is not None:
            pre.append(node.key)
            stack.append(node)
            node = node.left
        node = stack.pop()
        ino.append(node.key)
        node = node.right
    out.append('INORDER: ' + ' '.join(map(str, ino)))
    out.append('PREORDER: ' + ' '.join(map(str, pre)))
    return ' | '.join(out)
