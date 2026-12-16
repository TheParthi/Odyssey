def solve(s: str) -> str:
    words = []
    word = []
    for ch in s:
        if ch != " ":
            word.append(ch)
        elif word:
            words.append("".join(word))
            word = []
    if word:
        words.append("".join(word))
    return " ".join(reversed(words))
