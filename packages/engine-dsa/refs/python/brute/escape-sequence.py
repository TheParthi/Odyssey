def solve(literal: str) -> str:
    printed = ''
    i = 0
    while i < len(literal):
        c = literal[i]
        if c != '\\':
            printed = printed + c
            i = i + 1
        elif literal[i + 1] == 'n':
            printed = printed + '\n'
            i = i + 2
        elif literal[i + 1] == 't':
            printed = printed + '\t'
            i = i + 2
        else:
            printed = printed + literal[i + 1]
            i = i + 2
    return printed
