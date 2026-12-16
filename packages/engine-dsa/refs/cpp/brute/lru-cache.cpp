vector<optional<int>> solve(int cap, vector<Op>& ops) {
    vector<pair<int, int>> items;
    vector<optional<int>> out;
    for (auto& op : ops) {
        int at = -1;
        for (int i = 0; i < (int)items.size(); i++) if (items[i].first == op.key) { at = i; break; }
        if (op.name == "get") {
            if (at < 0) { out.push_back(-1); continue; }
            auto e = items[at];
            items.erase(items.begin() + at);
            items.push_back(e);
            out.push_back(e.second);
        } else {
            if (at >= 0) items.erase(items.begin() + at);
            else if ((int)items.size() == cap) items.erase(items.begin());
            items.push_back({op.key, op.value});
            out.push_back(nullopt);
        }
    }
    return out;
}
