int solve(string s) {
    int value = 0;
    for (char c : s) value = value * 2 + (c - '0');
    return value;
}
