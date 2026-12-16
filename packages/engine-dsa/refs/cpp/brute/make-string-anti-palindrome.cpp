static bool fillAPB(int pos, int n, const string& letters, vector<int>& left, string& out) {
    if (pos == n) return true;
    for (int t = 0; t < (int)letters.size(); t++) {
        if (left[t] == 0) continue;
        if (pos * 2 >= n && letters[t] == out[n - 1 - pos]) continue;
        left[t]--;
        out.push_back(letters[t]);
        if (fillAPB(pos + 1, n, letters, left, out)) return true;
        out.pop_back();
        left[t]++;
    }
    return false;
}

string solve(string& s) {
    map<char, int> cnt;
    for (char c : s) cnt[c]++;
    string letters;
    vector<int> left;
    for (auto& [c, k] : cnt) { letters += c; left.push_back(k); }
    string out;
    if (fillAPB(0, s.size(), letters, left, out)) return out;
    return "-1";
}
