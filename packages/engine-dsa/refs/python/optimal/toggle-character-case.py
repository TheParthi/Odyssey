def solve(ch: str) -> str:
    code = ord(ch[0])
    if 97 <= code <= 122:
        return chr(code - 32)
    if 65 <= code <= 90:
        return chr(code + 32)
    return ch
