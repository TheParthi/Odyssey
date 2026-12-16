from typing import Any, List, Optional

class _Node:
    __slots__ = ('val', 'next')
    def __init__(self, val, nxt):
        self.val = val
        self.next = nxt

class UndoLinkedList:
    def __init__(self):
        self.head = None
        self.count = 0
        self.history = []

    def insert_node(self, i, x):
        if i < 0 or i > self.count:
            return 'INVALID'
        self.place(i, x)
        self.history.append(('INSERT', i, x))
        return ''

    def delete_node(self, i):
        if i < 0 or i >= self.count:
            return 'INVALID'
        x = self.cut(i)
        self.history.append(('DELETE', i, x))
        return ''

    def undo(self):
        if not self.history:
            return 'EMPTY HISTORY'
        kind, i, x = self.history.pop()
        if kind == 'INSERT':
            self.cut(i)
        else:
            self.place(i, x)
        return ''

    def print_list(self):
        vals = []
        node = self.head
        while node is not None:
            vals.append(str(node.val))
            node = node.next
        return ' '.join(vals)

    def place(self, i, x):
        if i == 0:
            self.head = _Node(x, self.head)
        else:
            prev = self.head
            for _ in range(1, i):
                prev = prev.next
            prev.next = _Node(x, prev.next)
        self.count += 1

    def cut(self, i):
        if i == 0:
            x = self.head.val
            self.head = self.head.next
        else:
            prev = self.head
            for _ in range(1, i):
                prev = prev.next
            x = prev.next.val
            prev.next = prev.next.next
        self.count -= 1
        return x

def solve(ops: List[Op]) -> List[str]:
    ed = UndoLinkedList()
    out = []
    for op in ops:
        if op.op == 'INSERT':
            out.append(ed.insert_node(op.a1, op.a2))
        elif op.op == 'DELETE':
            out.append(ed.delete_node(op.a1))
        elif op.op == 'UNDO':
            out.append(ed.undo())
        else:
            out.append(ed.print_list())
    return out
