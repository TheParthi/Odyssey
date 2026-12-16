bool solve(vector<string>& sentence1, vector<string>& sentence2, vector<vector<string>>& similarPairs) {
    if (sentence1.size() != sentence2.size()) return false;
    unordered_map<string, vector<string>> adj;
    for (auto& p : similarPairs) {
        adj[p[0]].push_back(p[1]);
        adj[p[1]].push_back(p[0]);
    }
    for (size_t i = 0; i < sentence1.size(); i++) {
        unordered_set<string> seen{sentence1[i]};
        deque<string> queue{sentence1[i]};
        while (!queue.empty() && !seen.count(sentence2[i])) {
            string w = queue.front(); queue.pop_front();
            auto it = adj.find(w);
            if (it == adj.end()) continue;
            for (auto& y : it->second) if (seen.insert(y).second) queue.push_back(y);
        }
        if (!seen.count(sentence2[i])) return false;
    }
    return true;
}
