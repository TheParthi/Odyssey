from typing import Any, List, Optional


class Node:
    def __init__(self, val, left, right):
        self.val = val
        self.left = left
        self.right = right

    def evaluate(self):
        if self.left is None:
            return int(self.val)
        x = self.left.evaluate()
        y = self.right.evaluate()
        if self.val == '+':
            return x + y
        if self.val == '-':
            return x - y
        if self.val == '*':
            return x * y
        q = abs(x) // abs(y)
        return q if (x >= 0) == (y > 0) else -q


def solve(postfix: List[str]) -> int:
    stack = []
    for tok in postfix:
        if tok in ('+', '-', '*', '/'):
            right = stack.pop()
            left = stack.pop()
            stack.append(Node(tok, left, right))
        else:
            stack.append(Node(tok, None, None))
    return stack[0].evaluate()
