def solve(s: str) -> str:
    words = s.split(" ")
    fixed = []
    for word in words:
        if len(word) == 1:
            fixed.append(word.upper())
        else:
            fixed.append(word[0].upper() + word[1:-1] + word[-1].upper())
    return " ".join(fixed)
