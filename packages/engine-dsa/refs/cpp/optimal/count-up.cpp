string solve(int N) {
    string out;
    for (int i = 1; i <= N; i++) {
        if (i > 1) out += ' ';
        out += to_string(i);
    }
    return out;
}
