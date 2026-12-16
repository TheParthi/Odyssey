from typing import Any, List, Optional


def solve(s: str) -> bool:
    match = {')': '(', ']': '[', '}': '{'}
    stack = []
    for ch in s:
        if ch in '([{':
            stack.append(ch)
        elif not stack or stack.pop() != match.get(ch):
            return False
    return not stack
