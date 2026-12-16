string solve(int num) {
    long long v = (long long)num + 1;
    string code;
    while (v > 1) { code += char('0' + v % 2); v /= 2; }
    reverse(code.begin(), code.end());
    return code;
}
