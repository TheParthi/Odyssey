def solve(expression: str) -> int:
    ops = []
    vals = []
    i, n = 0, len(expression)
    while i < n:
        c = expression[i]
        if 'a' <= c <= 'z':
            ops.append(expression[i:i + 3])
            i += 4
        elif c == ',':
            i += 1
        elif c == ')':
            b = vals.pop()
            a = vals.pop()
            op = ops.pop()
            if op == 'add':
                vals.append(a + b)
            elif op == 'sub':
                vals.append(a - b)
            elif op == 'mul':
                vals.append(a * b)
            else:
                q = abs(a) // abs(b)
                vals.append(q if (a >= 0) == (b >= 0) else -q)
            i += 1
        else:
            j = i + 1
            while j < n and expression[j].isdigit():
                j += 1
            vals.append(int(expression[i:j]))
            i = j
    return vals[0]
