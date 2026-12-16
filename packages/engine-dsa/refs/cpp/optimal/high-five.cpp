vector<vector<int>> solve(vector<vector<int>>& items) {
    map<int, priority_queue<int, vector<int>, greater<int>>> heaps;
    for (auto& e : items) {
        auto& h = heaps[e[0]];
        h.push(e[1]);
        if (h.size() > 5) h.pop();
    }
    vector<vector<int>> out;
    for (auto& [id, h] : heaps) {
        int s = 0;
        while (!h.empty()) { s += h.top(); h.pop(); }
        int avg = s / 5;
        if (s % 5 != 0 && s < 0) avg--;
        out.push_back({id, avg});
    }
    return out;
}
