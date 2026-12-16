def solve(s: str) -> str:
    out = []
    for ch in s:
        code = ord(ch)
        if 97 <= code <= 122:
            out.append(chr(code - 32))
        elif 65 <= code <= 90:
            out.append(chr(code + 32))
        else:
            out.append(ch)
    return ''.join(out)
