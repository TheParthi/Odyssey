def solve(s: str) -> str:
    words = ["zero", "one", "two", "three", "four", "five", "six", "seven", "eight", "nine"]
    digit = {w: str(d) for d, w in enumerate(words)}
    out = []
    i = 0
    while i < len(s):
        ln = 3
        while ln <= 5 and s[i:i + ln] not in digit:
            ln += 1
        if ln <= 5:
            out.append(digit[s[i:i + ln]])
            i += ln
        else:
            i += 1
    return "".join(out)
