# Writes a comment, then everything under it, then the next one.
def solve(input):
    answers = []
    words_of = {}  # comment -> what it says
    replies_to = {"": []}  # comment -> its direct replies

    def write(parent, level, page):
        for reply in replies_to[parent]:
            page.append("-" * level + words_of[reply])
            write(reply, level + 1, page)

    for request in input["requests"]:
        name = request["name"]
        words_of[name] = request["words"]
        replies_to[name] = []
        replies_to[request["under"]].append(name)
        page = []
        write("", 0, page)
        answers.append(page)
    return answers
