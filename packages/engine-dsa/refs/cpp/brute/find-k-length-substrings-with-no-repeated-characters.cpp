int solve(string& s, int k) {
    int ans = 0;
    int n = s.size();
    for (int i = 0; i + k <= n; i++) {
        set<char> seen;
        for (int j = i; j < i + k; j++) {
            seen.insert(s[j]);
        }
        if ((int)seen.size() == k) {
            ans++;
        }
    }
    return ans;
}
