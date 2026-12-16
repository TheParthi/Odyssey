def solve(word: str, abbr: str) -> bool:
    pattern = ""
    num = 0
    for c in abbr:
        if c.isdigit():
            if num == 0 and c == "0":
                return False
            num = num * 10 + int(c)
        else:
            pattern += "?" * num
            num = 0
            pattern += c
        if len(pattern) + num > len(word):
            return False
    pattern += "?" * num
    if len(pattern) != len(word):
        return False
    for p, w in zip(pattern, word):
        if p != "?" and p != w:
            return False
    return True
