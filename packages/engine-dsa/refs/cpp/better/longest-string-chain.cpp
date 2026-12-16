static bool chainPred(const string& a, const string& b) {
    if (a.size() + 1 != b.size()) return false;
    for (size_t k = 0; k < b.size(); k++) if (b.substr(0, k) + b.substr(k + 1) == a) return true;
    return false;
}

int solve(vector<string>& words) {
    vector<string> w = words;
    stable_sort(w.begin(), w.end(), [](const string& a, const string& b) { return a.size() < b.size(); });
    vector<int> dp(w.size(), 1);
    int ans = 1;
    for (int i = 0; i < (int)w.size(); i++) {
        for (int j = 0; j < i; j++) if (chainPred(w[j], w[i])) dp[i] = max(dp[i], dp[j] + 1);
        ans = max(ans, dp[i]);
    }
    return ans;
}
