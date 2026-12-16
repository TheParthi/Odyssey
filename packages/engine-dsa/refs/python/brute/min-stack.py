from typing import Any, List, Optional

def solve(ops: List[Op]) -> List[int]:
    stack = []
    out = []
    for op in ops:
        if op.name == 'push':
            stack.append(op.x)
        elif op.name == 'pop':
            stack.pop()
        elif op.name == 'top':
            out.append(stack[-1])
        else:
            m = stack[0]
            for k in range(1, len(stack)):
                if stack[k] < m:
                    m = stack[k]
            out.append(m)
    return out
