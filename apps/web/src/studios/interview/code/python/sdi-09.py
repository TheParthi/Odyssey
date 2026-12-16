# Writes the best words under every beginning before anyone asks.
def solve(input):
    show = input["show"]
    answers = []
    best = {}  # beginning -> its best words
    ordered = sorted(input["words"], key=lambda entry: (-entry["times"], entry["word"]))
    for entry in ordered:
        word = entry["word"]
        for end in range(1, len(word) + 1):
            found = best.setdefault(word[:end], [])
            if len(found) < show:
                found.append(word)

    for request in input["requests"]:
        answers.append(best.get(request["typed"], []))
    return answers
