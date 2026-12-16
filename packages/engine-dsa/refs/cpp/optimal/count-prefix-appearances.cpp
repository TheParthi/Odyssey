vector<int> solve(string& s) {
    int n = s.size();
    if (n == 0) return {};
    vector<int> z(n, 0);
    z[0] = n;
    int l = 0, r = 0;
    for (int i = 1; i < n; i++) {
        if (i < r) z[i] = min(r - i, z[i - l]);
        while (i + z[i] < n && s[z[i]] == s[i + z[i]]) z[i]++;
        if (i + z[i] > r) { l = i; r = i + z[i]; }
    }
    vector<int> cnt(n + 2, 0);
    for (int k = 0; k < n; k++) cnt[z[k]]++;
    for (int len = n - 1; len >= 1; len--) cnt[len] += cnt[len + 1];
    return vector<int>(cnt.begin() + 1, cnt.begin() + n + 1);
}
