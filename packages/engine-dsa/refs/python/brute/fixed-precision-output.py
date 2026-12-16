def solve(N: str) -> str:
    dot = N.find('.')
    whole = N if dot == -1 else N[:dot]
    frac = '' if dot == -1 else N[dot + 1:]
    digits = [int(ch) for ch in whole + (frac + '000')[:3]]
    third = digits.pop()
    i = len(digits) - 1
    carry = 1 if third >= 5 else 0
    while carry == 1 and i >= 0:
        if digits[i] == 9:
            digits[i] = 0
            i = i - 1
        else:
            digits[i] = digits[i] + 1
            carry = 0
    if carry == 1:
        digits.insert(0, 1)
    k = len(digits) - 2
    printed = ''.join(map(str, digits[:k])) + '.' + ''.join(map(str, digits[k:]))
    return printed
