struct TrieNodeCS { map<char, int> next; long long cost = -1; };

int solve(string target, vector<string>& words, vector<int>& costs) {
    vector<TrieNodeCS> t(1);
    for (int w = 0; w < (int)words.size(); w++) {
        int node = 0;
        for (char ch : words[w]) {
            auto it = t[node].next.find(ch);
            if (it == t[node].next.end()) { t.push_back(TrieNodeCS()); t[node].next[ch] = t.size() - 1; node = t.size() - 1; }
            else node = it->second;
        }
        if (t[node].cost == -1 || costs[w] < t[node].cost) t[node].cost = costs[w];
    }
    int n = target.size();
    vector<long long> dp(n + 1, -1);
    dp[0] = 0;
    for (int i = 0; i < n; i++) {
        if (dp[i] == -1) continue;
        int node = 0;
        for (int j = i; j < n; j++) {
            auto it = t[node].next.find(target[j]);
            if (it == t[node].next.end()) break;
            node = it->second;
            if (t[node].cost != -1 && (dp[j + 1] == -1 || dp[i] + t[node].cost < dp[j + 1])) dp[j + 1] = dp[i] + t[node].cost;
        }
    }
    return (int)dp[n];
}
