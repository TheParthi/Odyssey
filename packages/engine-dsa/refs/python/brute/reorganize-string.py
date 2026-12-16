from typing import Any, List, Optional

def solve(s: str) -> str:
    chars = sorted(s)
    used = [False] * len(chars)
    out = []

    def place():
        if len(out) == len(chars):
            return True
        for i in range(len(chars)):
            if used[i] or (out and chars[i] == out[-1]):
                continue
            if i > 0 and chars[i] == chars[i - 1] and not used[i - 1]:
                continue
            used[i] = True
            out.append(chars[i])
            if place():
                return True
            out.pop()
            used[i] = False
        return False

    return ''.join(out) if place() else ''
