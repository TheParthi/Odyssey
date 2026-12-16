def solve(text: str) -> str:
    lo = 0
    hi = len(text) - 1
    while lo <= hi and text[lo] == ' ':
        lo += 1
    while hi >= lo and text[hi] == ' ':
        hi -= 1
    i = lo
    sign = 1
    if i <= hi and text[i] in '-+':
        sign = -1 if text[i] == '-' else 1
        i += 1
    if i > hi:
        return 'Invalid'
    value = 0
    while i <= hi:
        code = ord(text[i])
        if code < 48 or code > 57:
            return 'Invalid'
        value = value * 10 + (code - 48)
        i += 1
    value = sign * value
    if value < -100 or value > 100:
        return 'Invalid'
    return 'Valid'
