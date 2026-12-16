def solve(s: str) -> str:
    n = len(s)
    count = [0] * 26
    out = [''] * n
    for ch in s:
        count[ord(ch) - 97] += 1
    top = 0
    for c in range(1, 26):
        if count[c] > count[top]:
            top = c
    if count[top] > -(-n // 2):
        return ''
    pos = 0
    while count[top] > 0:
        out[pos] = chr(97 + top)
        count[top] -= 1
        pos += 2
    for c in range(26):
        while count[c] > 0:
            if pos >= n:
                pos = 1
            out[pos] = chr(97 + c)
            count[c] -= 1
            pos += 2
    return ''.join(out)
