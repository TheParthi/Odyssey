from typing import Any, List, Optional


def solve(str: Any) -> Any:
    s = str
    stack = []
    result = None
    i = 0

    def attach(v):
        nonlocal result
        if not stack:
            result = v
        elif isinstance(stack[-1][0], list):
            stack[-1][0].append(v)
        else:
            stack[-1][0][stack[-1][1]] = v
            stack[-1][1] = None

    while i < len(s):
        c = s[i]
        if c == '{':
            stack.append([{}, None])
            i += 1
        elif c == '[':
            stack.append([[], None])
            i += 1
        elif c == '}' or c == ']':
            attach(stack.pop()[0])
            i += 1
        elif c == '"':
            j = s.index('"', i + 1)
            if stack and not isinstance(stack[-1][0], list) and stack[-1][1] is None:
                stack[-1][1] = s[i + 1:j]
            else:
                attach(s[i + 1:j])
            i = j + 1
        elif c == 't':
            attach(True)
            i += 4
        elif c == 'f':
            attach(False)
            i += 5
        elif c == 'n':
            attach(None)
            i += 4
        elif c == '-' or '0' <= c <= '9':
            j = i + 1
            while j < len(s) and s[j] in '0123456789.eE+-':
                j += 1
            x = float(s[i:j])
            attach(int(x) if x.is_integer() and abs(x) < 2 ** 53 else x)
            i = j
        else:
            i += 1
    return result
