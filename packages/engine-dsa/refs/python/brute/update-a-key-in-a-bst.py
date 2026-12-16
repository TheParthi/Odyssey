from typing import Any, List, Optional

class _Node:
    def __init__(self, key):
        self.key = key
        self.left = None
        self.right = None

def _insert(node, k):
    if node is None:
        return _Node(k)
    if k < node.key:
        node.left = _insert(node.left, k)
    else:
        node.right = _insert(node.right, k)
    return node

def _has(node, k):
    if node is None:
        return False
    return node.key == k or _has(node.left, k) or _has(node.right, k)

def _remove(node, k):
    if k < node.key:
        node.left = _remove(node.left, k)
    elif k > node.key:
        node.right = _remove(node.right, k)
    elif node.left is None:
        return node.right
    elif node.right is None:
        return node.left
    else:
        s = node.right
        while s.left is not None:
            s = s.left
        node.key = s.key
        node.right = _remove(node.right, s.key)
    return node

def _walk(node, mode, acc):
    if node is None:
        return acc
    if mode == "pre":
        acc.append(str(node.key))
    _walk(node.left, mode, acc)
    if mode == "in":
        acc.append(str(node.key))
    _walk(node.right, mode, acc)
    return acc

def solve(keys: List[int], updates: List[List[int]]) -> str:
    root = None
    for k in keys:
        root = _insert(root, k)
    out = []
    for a, b in updates:
        if not _has(root, a):
            out.append("NOT FOUND")
        elif a != b and _has(root, b):
            out.append("EXISTS")
        elif a != b:
            root = _insert(_remove(root, a), b)
    out.append("INORDER: " + " ".join(_walk(root, "in", [])))
    out.append("PREORDER: " + " ".join(_walk(root, "pre", [])))
    return " | ".join(out)
