vector<int> solve(int length, vector<Op>& ops) {
    vector<vector<pair<int,int>>> hist(length);
    int snapId = 0;
    vector<int> out;
    for (auto& o : ops) {
        if (o.op == "set") {
            auto& h = hist[*o.a1];
            if (!h.empty() && h.back().first == snapId) h.back().second = *o.a2;
            else h.push_back({snapId, *o.a2});
        } else if (o.op == "snap") {
            out.push_back(snapId++);
        } else {
            auto& h = hist[*o.a1];
            int lo = 0, hi = (int)h.size() - 1, ans = 0;
            while (lo <= hi) {
                int mid = (lo + hi) >> 1;
                if (h[mid].first <= *o.a2) { ans = h[mid].second; lo = mid + 1; } else hi = mid - 1;
            }
            out.push_back(ans);
        }
    }
    return out;
}
