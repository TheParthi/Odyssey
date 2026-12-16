vector<int> solve(string& text, string& pattern) {
    string s = pattern + "$" + text;
    int m = pattern.size(), len = s.size();
    vector<int> z(len, 0), res;
    int l = 0, r = 0;
    for (int i = 1; i < len; i++) {
        if (i < r) z[i] = min(r - i, z[i - l]);
        while (i + z[i] < len && s[z[i]] == s[i + z[i]]) z[i]++;
        if (i + z[i] > r) {
            l = i;
            r = i + z[i];
        }
        if (z[i] == m) res.push_back(i - m - 1);
    }
    return res;
}
