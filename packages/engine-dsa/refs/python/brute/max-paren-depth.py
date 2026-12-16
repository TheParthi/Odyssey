def solve(s: str) -> int:
    stack = []
    best = 0
    for ch in s:
        if ch == '(':
            stack.append(ch)
            best = max(best, len(stack))
        elif ch == ')':
            stack.pop()
    return best
