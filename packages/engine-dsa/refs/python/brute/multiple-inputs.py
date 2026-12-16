def solve(stdin: str) -> str:
    tokens = []
    current = ''
    for ch in stdin:
        if ch == ' ' or ch == '\n':
            if current != '':
                tokens.append(current)
                current = ''
        else:
            current = current + ch
    if current != '':
        tokens.append(current)
    name = tokens[0]
    age = 0
    for d in tokens[1]:
        age = age * 10 + (ord(d) - 48)
    printed = name + '\n' + str(age)
    return printed
