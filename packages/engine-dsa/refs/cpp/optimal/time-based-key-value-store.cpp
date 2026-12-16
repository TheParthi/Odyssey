vector<string> solve(vector<Op>& ops) {
    unordered_map<string, vector<pair<int, string>>> mp;
    vector<string> out;
    for (auto& o : ops) {
        if (o.op == "set") {
            mp[o.a1].push_back({o.a3, o.a2});
        } else {
            string ans = "";
            auto it = mp.find(o.a1);
            if (it != mp.end()) {
                auto& list = it->second;
                int lo = 0, hi = (int)list.size() - 1;
                while (lo <= hi) {
                    int mid = (lo + hi) >> 1;
                    if (list[mid].first <= o.a3) { ans = list[mid].second; lo = mid + 1; } else hi = mid - 1;
                }
            }
            out.push_back(ans);
        }
    }
    return out;
}
