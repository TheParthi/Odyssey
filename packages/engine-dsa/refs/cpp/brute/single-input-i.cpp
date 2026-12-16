string solve(string& line) {
    size_t i = 0;
    while (i < line.size() && line[i] == ' ') i++;
    int sign = 1;
    if (i < line.size() && (line[i] == '-' || line[i] == '+')) {
        sign = line[i] == '-' ? -1 : 1;
        i++;
    }
    long long value = 0;
    while (i < line.size() && line[i] >= '0' && line[i] <= '9') {
        value = value * 10 + (line[i] - 48);
        i++;
    }
    value = sign * value;
    string printed = to_string(value);
    return printed;
}
