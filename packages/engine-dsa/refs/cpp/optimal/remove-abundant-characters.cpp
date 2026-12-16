string solve(string& s, int k) {
    int cnt[26] = {};
    for (char c : s) cnt[c - 'a']++;
    string out;
    for (char c : s) if (cnt[c - 'a'] < k) out += c;
    return out;
}
