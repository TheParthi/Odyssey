def solve(a: int, b: int, op: str) -> int:
    left = a != 0
    if op == '&&':
        return 1 if left and b != 0 else 0
    return 1 if left or b != 0 else 0
