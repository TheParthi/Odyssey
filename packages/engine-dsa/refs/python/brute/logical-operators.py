def solve(a: int, b: int, op: str) -> int:
    x = 0
    if a != 0:
        x = 1
    y = 0
    if b != 0:
        y = 1
    result = 0
    if op == '&&':
        if x == 1 and y == 1:
            result = 1
    else:
        if x == 1 or y == 1:
            result = 1
    return result
