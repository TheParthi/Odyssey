int solve(string& s) {
    vector<int> cnt(26, 0);
    for (char ch : s) cnt[ch - 'a']++;
    sort(cnt.rbegin(), cnt.rend());
    int total = 0;
    for (int i = 0; i < 26; i++) {
        if (cnt[i] == 0) break;
        total += cnt[i] * (i / 9 + 1);
    }
    return total;
}
