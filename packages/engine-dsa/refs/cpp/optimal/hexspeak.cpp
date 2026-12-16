string solve(string& num) {
    const string map = "OI########ABCDEF";
    long long n = stoll(num);
    string out;
    while (n > 0) {
        char ch = map[n % 16];
        if (ch == '#') return "ERROR";
        out += ch;
        n /= 16;
    }
    reverse(out.begin(), out.end());
    return out;
}
