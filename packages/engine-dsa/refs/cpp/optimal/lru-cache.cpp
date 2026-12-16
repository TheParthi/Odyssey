vector<optional<int>> solve(int cap, vector<Op>& ops) {
    list<pair<int, int>> order;
    unordered_map<int, list<pair<int, int>>::iterator> map;
    vector<optional<int>> out;
    for (auto& op : ops) {
        auto it = map.find(op.key);
        if (op.name == "get") {
            if (it == map.end()) { out.push_back(-1); continue; }
            order.splice(order.begin(), order, it->second);
            out.push_back(it->second->second);
        } else {
            if (it != map.end()) {
                it->second->second = op.value;
                order.splice(order.begin(), order, it->second);
            } else {
                if ((int)map.size() == cap) {
                    map.erase(order.back().first);
                    order.pop_back();
                }
                order.push_front({op.key, op.value});
                map[op.key] = order.begin();
            }
            out.push_back(nullopt);
        }
    }
    return out;
}
