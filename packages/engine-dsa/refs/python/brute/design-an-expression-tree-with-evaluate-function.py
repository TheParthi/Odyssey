from typing import List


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
    items = [Node(tok, None, None) for tok in postfix]
    while len(items) > 1:
        i = 2
        while items[i].left is not None or items[i].val not in ('+', '-', '*', '/'):
            i += 1
        items[i].left = items[i - 2]
        items[i].right = items[i - 1]
        del items[i - 2:i]
    return items[0].evaluate()
