from typing import Any, List, Optional


def solve(s: str) -> str:
    stack = []
    for ch in s:
        if 'a' <= ch <= 'z':
            stack.append(ch)
        else:
            right = stack.pop()
            left = stack.pop()
            stack.append('(' + left + ch + right + ')')
    return stack.pop()
