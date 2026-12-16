static bool wbCan(const string& s, const unordered_set<string>& dict, int start) {
    if (start == (int)s.size()) return true;
    for (int end = start + 1; end <= (int)s.size(); end++)
        if (dict.count(s.substr(start, end - start)) && wbCan(s, dict, end)) return true;
    return false;
}

bool solve(string& s, vector<string>& wordDict) {
    unordered_set<string> dict(wordDict.begin(), wordDict.end());
    return wbCan(s, dict, 0);
}
