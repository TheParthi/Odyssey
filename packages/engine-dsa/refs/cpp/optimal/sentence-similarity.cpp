bool solve(vector<string>& sentence1, vector<string>& sentence2, vector<vector<string>>& similarPairs) {
    if (sentence1.size() != sentence2.size()) return false;
    unordered_set<string> seen;
    for (auto& p : similarPairs) seen.insert(p[0] + "#" + p[1]);
    for (size_t i = 0; i < sentence1.size(); i++) {
        const string& a = sentence1[i];
        const string& b = sentence2[i];
        if (a == b) continue;
        if (!seen.count(a + "#" + b) && !seen.count(b + "#" + a)) return false;
    }
    return true;
}
