static int longestLPM(const string& s, int i, int j, char last, map<tuple<int, int, char>, int>& memo) {
    if (i >= j) return 0;
    auto key = make_tuple(i, j, last);
    auto it = memo.find(key);
    if (it != memo.end()) return it->second;
    int best;
    if (s[i] == s[j] && s[i] != last) best = 2 + longestLPM(s, i + 1, j - 1, s[i], memo);
    else best = max(longestLPM(s, i + 1, j, last, memo), longestLPM(s, i, j - 1, last, memo));
    memo[key] = best;
    return best;
}

int solve(string s) {
    map<tuple<int, int, char>, int> memo;
    return longestLPM(s, 0, (int)s.size() - 1, '\0', memo);
}
