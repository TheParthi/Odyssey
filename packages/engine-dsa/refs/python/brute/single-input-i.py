def solve(line: str) -> str:
    i = 0
    while i < len(line) and line[i] == ' ':
        i += 1
    sign = 1
    if i < len(line) and line[i] in '-+':
        sign = -1 if line[i] == '-' else 1
        i += 1
    value = 0
    while i < len(line) and '0' <= line[i] <= '9':
        value = value * 10 + (ord(line[i]) - 48)
        i += 1
    value = sign * value
    printed = str(value)
    return printed
