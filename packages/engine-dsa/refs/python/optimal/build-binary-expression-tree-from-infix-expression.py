from typing import Optional


def solve(s: str) -> Optional[TreeNode]:
    prec = {'+': 1, '-': 1, '*': 2, '/': 2}
    nodes = []
    ops = []

    def apply():
        op = ops.pop()
        right = nodes.pop()
        left = nodes.pop()
        nodes.append(TreeNode(op, left, right))

    for c in s:
        if c.isdigit():
            nodes.append(TreeNode(c))
        elif c == '(':
            ops.append(c)
        elif c == ')':
            while ops[-1] != '(':
                apply()
            ops.pop()
        else:
            while ops and ops[-1] != '(' and prec[ops[-1]] >= prec[c]:
                apply()
            ops.append(c)
    while ops:
        apply()
    return nodes[0] if nodes else None
