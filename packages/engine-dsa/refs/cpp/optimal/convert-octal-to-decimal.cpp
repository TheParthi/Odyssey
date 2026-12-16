long long solve(string& N) {
    long long value = 0;
    for (char c : N) value = value * 8 + (c - '0');
    return value;
}
