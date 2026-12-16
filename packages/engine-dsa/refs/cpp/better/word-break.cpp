static bool wbCan(const string& s, const unordered_set<string>& dict, vector<int>& memo, int start) {
    if (start == (int)s.size()) return true;
    if (memo[start] != -1) return memo[start] == 1;
    for (int end = start + 1; end <= (int)s.size(); end++)
        if (dict.count(s.substr(start, end - start)) && wbCan(s, dict, memo, end)) {
            memo[start] = 1;
            return true;
        }
    memo[start] = 0;
    return false;
}

bool solve(string& s, vector<string>& wordDict) {
    unordered_set<string> dict(wordDict.begin(), wordDict.end());
    vector<int> memo(s.size(), -1);
    return wbCan(s, dict, memo, 0);
}
