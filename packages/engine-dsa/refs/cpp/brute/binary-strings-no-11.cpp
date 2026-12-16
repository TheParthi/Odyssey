vector<string> solve(int n) {
    vector<string> out;
    for (int x = 0; x < (1 << n); x++) {
        string s;
        for (int v = x; v > 0; v >>= 1) s = char('0' + (v & 1)) + s;
        if (s.empty()) s = "0";
        if ((int)s.size() < n) s = string(n - s.size(), '0') + s;
        if (s.find("11") == string::npos) out.push_back(s);
    }
    return out;
}
