string solve(string& s, int k) {
    vector<int> cnt(26, 0);
    vector<long long> last(26, LLONG_MIN / 2);
    for (char ch : s) cnt[ch - 'a']++;
    string out;
    for (int pos = 0; pos < (int)s.size(); pos++) {
        int pick = -1;
        for (int c = 0; c < 26; c++) {
            if (cnt[c] > 0 && pos - last[c] >= k && (pick == -1 || cnt[c] > cnt[pick])) pick = c;
        }
        if (pick == -1) return "";
        out += (char)('a' + pick);
        cnt[pick]--;
        last[pick] = pos;
    }
    return out;
}
