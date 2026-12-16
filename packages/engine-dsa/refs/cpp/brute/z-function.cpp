vector<int> solve(string& text, string& pattern) {
    string s = pattern + "$" + text;
    int m = pattern.size(), L = s.size();
    vector<int> z(L, 0), res;
    for (int i = 1; i < L; i++) {
        while (i + z[i] < L && s[z[i]] == s[i + z[i]]) z[i]++;
        if (z[i] == m) res.push_back(i - m - 1);
    }
    return res;
}
