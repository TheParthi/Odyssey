from typing import List


def solve(s: str) -> int:
    if len(s) % 2 == 1:
        return -1
    stack: List[str] = []
    for ch in s:
        if ch == ')' and stack and stack[-1] == '(':
            stack.pop()
        else:
            stack.append(ch)
    opened = sum(1 for ch in stack if ch == '(')
    closed = len(stack) - opened
    return (opened + 1) // 2 + (closed + 1) // 2
