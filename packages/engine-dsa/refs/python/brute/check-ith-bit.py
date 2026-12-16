def solve(n: int, i: int) -> bool:
    bin_text = ("-" if n < 0 else "") + bin(abs(n))[2:]
    pos = len(bin_text) - 1 - i
    if pos < 0:
        return False
    return bin_text[pos] == "1"
