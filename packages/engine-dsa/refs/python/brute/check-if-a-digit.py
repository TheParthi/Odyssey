def solve(ch: str) -> str:
    digits = "0123456789"
    for k in range(len(digits)):
        if digits[k] == ch:
            return "Digit"
    return "Not Digit"
