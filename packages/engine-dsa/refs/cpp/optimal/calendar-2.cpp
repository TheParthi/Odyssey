vector<bool> solve(vector<vector<int>>& books) {
    vector<pair<int,int>> events, overlaps;
    vector<bool> out;
    for (auto& b : books) {
        int start = b[0], end = b[1];
        bool ok = true;
        for (auto& o : overlaps) if (max(o.first, start) < min(o.second, end)) { ok = false; break; }
        if (ok) {
            for (auto& e : events) {
                int lo = max(e.first, start), hi = min(e.second, end);
                if (lo < hi) overlaps.push_back({lo, hi});
            }
            events.push_back({start, end});
        }
        out.push_back(ok);
    }
    return out;
}
