bool solve(string s) {
    string quotient;
    int rem = 0;
    for (char c : s) {
        int cur = rem * 10 + (c - '0');
        quotient += char('0' + cur / 9);
        rem = cur % 9;
    }
    return rem == 0;
}
