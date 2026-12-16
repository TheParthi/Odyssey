from typing import List


class _Node:
    __slots__ = ('next', 'pass_', 'end')

    def __init__(self) -> None:
        self.next = {}
        self.pass_ = 0
        self.end = 0


def solve(ops: List[List[str]]) -> List[int]:
    root = _Node()
    out = []
    for kind, word in ops:
        node = root
        for ch in word:
            if ch not in node.next:
                if kind != 'insert':
                    node = None
                    break
                node.next[ch] = _Node()
            node = node.next[ch]
            if kind == 'insert':
                node.pass_ += 1
        if kind == 'insert':
            node.end += 1
        elif kind == 'count':
            out.append(node.end if node else 0)
        elif kind == 'starts':
            out.append(node.pass_ if node else 0)
        elif node is not None and node.end > 0:
            node = root
            for ch in word:
                node = node.next[ch]
                node.pass_ -= 1
            node.end -= 1
    return out
