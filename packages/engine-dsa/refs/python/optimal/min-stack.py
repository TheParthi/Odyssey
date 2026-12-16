from typing import Any, List, Optional


def solve(ops: List[Op]) -> List[int]:
    stack = []
    out = []
    for op in ops:
        if op.name == 'push':
            mn = op.x if not stack else min(op.x, stack[-1][1])
            stack.append((op.x, mn))
        elif op.name == 'pop':
            stack.pop()
        elif op.name == 'top':
            out.append(stack[-1][0])
        else:
            out.append(stack[-1][1])
    return out
