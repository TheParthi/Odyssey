def solve(ch: str) -> str:
    code = ord(ch[0])
    if 48 <= code <= 57:
        return "Digit"
    return "Not Digit"
