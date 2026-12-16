int solve(int n) {
    string s = to_string(n);
    int len = s.size();
    if (len % 2 == 1) return (int)stoll("1" + string((len + 1) / 2, '0') + string((len - 1) / 2, '1'));
    int half = len / 2;
    vector<int> ev(len + 1, 0);
    for (int p = 0; p < len; p++) ev[p + 1] = ev[p] + ((s[p] - '0') % 2 == 0 ? 1 : 0);
    if (ev[len] == half) return n;
    for (int i = len - 1; i >= 0; i--) {
        for (int d = s[i] - '0' + 1; d <= 9; d++) {
            int e = half - ev[i] - (d % 2 == 0 ? 1 : 0);
            int o = half - (i - ev[i]) - (d % 2 == 1 ? 1 : 0);
            if (e >= 0 && o >= 0) return (int)stoll(s.substr(0, i) + char('0' + d) + string(e, '0') + string(o, '1'));
        }
    }
    return (int)stoll("1" + string(half + 1, '0') + string(half, '1'));
}
