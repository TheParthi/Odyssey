vector<bool> solve(vector<Op>& ops) {
    vector<pair<int,int>> parts;
    vector<bool> out;
    for (auto& o : ops) {
        int left = o.a1, right = o.a2;
        if (o.op == "add") {
            vector<pair<int,int>> before, after;
            int s = left, e = right;
            for (auto& p : parts) {
                if (p.second < s) before.push_back(p);
                else if (p.first > e) after.push_back(p);
                else { s = min(s, p.first); e = max(e, p.second); }
            }
            before.push_back({s, e});
            before.insert(before.end(), after.begin(), after.end());
            parts = before;
        } else if (o.op == "remove") {
            vector<pair<int,int>> next;
            for (auto& p : parts) {
                if (p.second <= left || p.first >= right) next.push_back(p);
                else {
                    if (p.first < left) next.push_back({p.first, left});
                    if (p.second > right) next.push_back({right, p.second});
                }
            }
            parts = next;
        } else {
            int lo = 0, hi = (int)parts.size() - 1, hit = -1;
            while (lo <= hi) {
                int mid = (lo + hi) >> 1;
                if (parts[mid].first <= left) { hit = mid; lo = mid + 1; } else hi = mid - 1;
            }
            out.push_back(hit >= 0 && parts[hit].second >= right);
        }
    }
    return out;
}
