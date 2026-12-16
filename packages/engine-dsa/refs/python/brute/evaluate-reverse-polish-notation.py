from typing import Any, List, Optional

def solve(tokens: List[str]) -> int:
    t = tokens[:]
    while len(t) > 1:
        k = 0
        while t[k] not in ("+", "-", "*", "/"):
            k += 1
        a = int(t[k - 2])
        b = int(t[k - 1])
        op = t[k]
        if op == "+":
            v = a + b
        elif op == "-":
            v = a - b
        elif op == "*":
            v = a * b
        else:
            v = abs(a) // abs(b)
            if (a < 0) != (b < 0):
                v = -v
        t[k - 2:k + 1] = [str(v)]
    return int(t[0])
