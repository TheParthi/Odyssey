int solve(vector<string>& words) {
    vector<string> w = words;
    stable_sort(w.begin(), w.end(), [](const string& a, const string& b) { return a.size() < b.size(); });
    unordered_map<string, int> best;
    int ans = 0;
    for (auto& word : w) {
        int len = 1;
        for (size_t k = 0; k < word.size(); k++) {
            string prev = word.substr(0, k) + word.substr(k + 1);
            auto it = best.find(prev);
            if (it != best.end()) len = max(len, it->second + 1);
        }
        best[word] = len;
        ans = max(ans, len);
    }
    return ans;
}
