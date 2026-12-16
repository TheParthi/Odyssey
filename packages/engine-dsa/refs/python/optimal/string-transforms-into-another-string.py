def solve(str1: str, str2: str) -> bool:
    if str1 == str2:
        return True
    to = {}
    for a, b in zip(str1, str2):
        if a in to and to[a] != b:
            return False
        to[a] = b
    return len(set(str2)) < 26
