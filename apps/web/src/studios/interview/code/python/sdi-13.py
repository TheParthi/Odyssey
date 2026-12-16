# Cuts a file into blocks and sends only those never sent before.
def solve(input):
    size = input["size"]
    answers = []
    sent = set()  # every block that was ever sent

    for request in input["requests"]:
        content = request["content"]
        send = []
        for start in range(0, len(content), size):
            block = content[start:start + size]
            if block not in sent:
                sent.add(block)
                send.append(block)
        answers.append(send)
    return answers
