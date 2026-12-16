string solve(string& stdin) {
    string name = "";
    size_t i = 0;
    while (stdin[i] != '\n') {
        name = name + stdin[i];
        i++;
    }
    i++;
    long long age = 0;
    while (i < stdin.size()) {
        age = age * 10 + (stdin[i] - 48);
        i++;
    }
    string printed = name + "\n" + to_string(age);
    return printed;
}
