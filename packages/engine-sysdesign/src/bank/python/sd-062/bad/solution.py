# Planted bug: sizes count characters, not UTF-8 bytes.
"""sd-062 Dictionary encoding: distinct values get codes in first-seen order; codes are 1, 2 or 4 bytes wide."""


def utf8(s):
    return len(s)


def solve(input):
    values = input["values"]
    index, dictionary, codes = {}, [], []
    for v in values:
        if v not in index:
            index[v] = len(dictionary)
            dictionary.append(v)
        codes.append(index[v])
    width = 1 if len(dictionary) <= 256 else 2 if len(dictionary) <= 65536 else 4
    return {
        "dictionary": dictionary,
        "codes": codes,
        "codeWidth": width,
        "rawBytes": sum(utf8(v) for v in values),
        "encodedBytes": sum(utf8(v) for v in dictionary) + len(codes) * width,
    }
