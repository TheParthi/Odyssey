vector<int> solve(string& s) {
    int n = (int) s.size();
    vector<int> cnt(n, 0);
    for (int j = 0; j < n; j++) {
        int len = 0;
        while (j + len < n && s[j + len] == s[len]) {
            cnt[len] += 1;
            len++;
        }
    }
    return cnt;
}
