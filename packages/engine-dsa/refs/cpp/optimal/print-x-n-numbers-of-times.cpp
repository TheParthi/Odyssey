string solve(int x, int n) {
    string out, s = to_string(x);
    for (int i = 0; i < n; i++) {
        if (i > 0) out += ' ';
        out += s;
    }
    return out;
}
