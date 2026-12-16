# Goes down at once, and up one size at a time.
def solve(input):
    sizes = input["sizes"]
    answers = []
    at = 0  # the place of the size we are at

    for request in input["requests"]:
        speed = request["speed"]
        fits = 0
        while fits + 1 < len(sizes) and sizes[fits + 1]["needs"] <= speed:
            fits += 1
        if fits < at:
            at = fits
        elif fits > at:
            at += 1
        answers.append(sizes[at]["name"])
    return answers
