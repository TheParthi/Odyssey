def solve(n: int) -> int:
    bin_text = bin(n)[2:]
    for k in range(len(bin_text) - 1, -1, -1):
        if bin_text[k] == "0":
            return n + 2 ** (len(bin_text) - 1 - k)
    return n + 2 ** len(bin_text)
