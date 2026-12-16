def solve(stdin: str) -> str:
    name = ''
    i = 0
    while stdin[i] != '\n':
        name = name + stdin[i]
        i += 1
    i += 1
    age = 0
    while i < len(stdin):
        age = age * 10 + (ord(stdin[i]) - 48)
        i += 1
    printed = name + '\n' + str(age)
    return printed
