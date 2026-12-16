vector<long long> solve(vector<long long>& v1, vector<int>& v2) {
    vector<long long> out;
    deque<pair<int, int>> q;
    if (!v1.empty()) q.push_back({0, 0});
    if (!v2.empty()) q.push_back({1, 0});
    while (!q.empty()) {
        auto [w, pos] = q.front(); q.pop_front();
        int len = w == 0 ? v1.size() : v2.size();
        if (pos + 1 < len) q.push_back({w, pos + 1});
        out.push_back(w == 0 ? v1[pos] : (long long)v2[pos]);
    }
    return out;
}
