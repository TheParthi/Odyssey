def solve(c: str) -> int:
    code = 32
    while chr(code) != c:
        code += 1
    return code
