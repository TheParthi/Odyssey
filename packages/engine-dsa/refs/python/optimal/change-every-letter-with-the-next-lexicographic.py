def solve(s: str) -> str:
    out = []
    for ch in s:
        code = ord(ch)
        if code == 122 or code == 90:
            out.append(chr(code - 25))
        elif 97 <= code < 122 or 65 <= code < 90:
            out.append(chr(code + 1))
        else:
            out.append(ch)
    return ''.join(out)
