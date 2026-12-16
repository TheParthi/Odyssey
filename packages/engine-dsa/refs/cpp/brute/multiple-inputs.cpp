string solve(string& stdin) {
    vector<string> tokens;
    string current = "";
    for (char ch : stdin) {
        if (ch == ' ' || ch == '\n') {
            if (!current.empty()) {
                tokens.push_back(current);
                current = "";
            }
        } else {
            current = current + ch;
        }
    }
    if (!current.empty()) tokens.push_back(current);
    string name = tokens[0];
    long long age = 0;
    for (char d : tokens[1]) age = age * 10 + (d - 48);
    string printed = name + "\n" + to_string(age);
    return printed;
}
