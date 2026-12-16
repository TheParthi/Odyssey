def solve(expression: str) -> int:
    e = expression
    while '(' in e:
        open_ = e.rfind('(')
        close = e.find(')', open_)
        op = e[open_ - 3:open_]
        parts = e[open_ + 1:close].split(',')
        a = int(parts[0])
        b = int(parts[1])
        if op == 'add':
            v = a + b
        elif op == 'sub':
            v = a - b
        elif op == 'mul':
            v = a * b
        else:
            q = abs(a) // abs(b)
            v = q if (a < 0) == (b < 0) else -q
        e = e[:open_ - 3] + str(v) + e[close + 1:]
    return int(e)
