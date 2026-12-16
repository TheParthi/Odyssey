# Looks only in the person's map square and the eight around it.
def solve(input):
    square = input["square"]
    answers = []
    in_square = {}  # (2, 0) -> the places in that square
    for place in input["places"]:
        key = (place["x"] // square, place["y"] // square)
        in_square.setdefault(key, []).append(place)

    for request in input["requests"]:
        x = request["x"]
        y = request["y"]
        far = request["far"]
        column = x // square
        row = y // square
        near = []
        for c in range(column - 1, column + 2):
            for r in range(row - 1, row + 2):
                for place in in_square.get((c, r), []):
                    way = (place["x"] - x) ** 2 + (place["y"] - y) ** 2
                    if way <= far * far:
                        near.append((way, place["name"]))
        near.sort()
        answers.append([name for way, name in near])
    return answers
