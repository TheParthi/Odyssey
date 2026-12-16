bool solve(string& s, vector<string>& wordDict) {
    unordered_set<string> dict(wordDict.begin(), wordDict.end());
    int n = s.size();
    vector<bool> ok(n + 1, false);
    ok[0] = true;
    for (int end = 1; end <= n; end++) {
        for (int start = 0; start < end; start++) {
            if (ok[start] && dict.count(s.substr(start, end - start))) {
                ok[end] = true;
                break;
            }
        }
    }
    return ok[n];
}
