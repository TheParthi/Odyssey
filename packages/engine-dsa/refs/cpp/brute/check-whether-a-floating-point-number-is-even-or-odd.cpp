string solve(string num) {
    long long value = 0;
    size_t i = num[0] == '-' ? 1 : 0;
    while (i < num.size() && num[i] != '.') {
        value = value * 10 + (num[i] - '0');
        i++;
    }
    if (value % 2 == 0) return "even";
    return "odd";
}
