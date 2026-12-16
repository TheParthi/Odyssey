from typing import Any, List, Optional


def solve(s: str) -> str:
    stack = []
    for ch in reversed(s):
        if 'a' <= ch <= 'z':
            stack.append(ch)
        else:
            left = stack.pop()
            right = stack.pop()
            stack.append('(' + left + ch + right + ')')
    return stack.pop()
