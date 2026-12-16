int solve(int n) {
    string s = to_string(n);
    int result = 0;
    for (int i = 0; i < (int)s.size(); i++) {
        int d = s[i] - '0';
        if (9 - d < d && !(i == 0 && d == 9)) d = 9 - d;
        result = result * 10 + d;
    }
    return result;
}
