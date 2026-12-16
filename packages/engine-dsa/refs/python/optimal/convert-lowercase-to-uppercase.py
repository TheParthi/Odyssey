def solve(ch: str) -> str:
    code = ord(ch[0])
    if 97 <= code <= 122:
        return chr(code - 32)
    return ch
