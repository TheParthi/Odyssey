string solve(string& line) {
    bool neg = false;
    size_t i = 0;
    if (line[0] == '-') {
        neg = true;
        i = 1;
    }
    long long value = 0;
    while (i < line.size()) {
        value = value * 10 + (line[i] - 48);
        i++;
    }
    if (neg) value = -value;
    string printed = to_string(value);
    return printed;
}
