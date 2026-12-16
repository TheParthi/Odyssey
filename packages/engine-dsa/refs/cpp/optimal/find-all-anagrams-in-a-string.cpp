vector<int> solve(string& s, string& p) {
    vector<int> res;
    int m = p.size();
    int cnt[26] = {0};
    for (char c : p) cnt[c - 'a']++;
    for (int i = 0; i < (int)s.size(); i++) {
        cnt[s[i] - 'a']--;
        if (i >= m) cnt[s[i - m] - 'a']++;
        if (i >= m - 1) {
            bool zero = true;
            for (int x : cnt) if (x != 0) { zero = false; break; }
            if (zero) res.push_back(i - m + 1);
        }
    }
    return res;
}
