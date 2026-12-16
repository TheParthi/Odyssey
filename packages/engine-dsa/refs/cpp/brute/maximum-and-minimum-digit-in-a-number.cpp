vector<int> solve(long long n) {
    string text = to_string(n);
    int lo = -1, hi = -1;
    for (int d = 0; d <= 9; d++) {
        if (text.find(char('0' + d)) != string::npos) {
            if (lo == -1) lo = d;
            hi = d;
        }
    }
    return {lo, hi};
}
