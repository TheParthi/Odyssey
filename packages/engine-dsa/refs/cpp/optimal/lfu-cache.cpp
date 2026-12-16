vector<optional<int>> solve(int cap, vector<Op>& ops) {
    struct Entry { int value, cnt; list<int>::iterator pos; };
    unordered_map<int, Entry> nodes;
    unordered_map<int, list<int>> buckets;
    int minFreq = 0;
    auto touch = [&](int key) {
        Entry& e = nodes[key];
        list<int>& old = buckets[e.cnt];
        old.erase(e.pos);
        if (old.empty()) {
            buckets.erase(e.cnt);
            if (minFreq == e.cnt) minFreq++;
        }
        e.cnt++;
        list<int>& now = buckets[e.cnt];
        now.push_back(key);
        e.pos = prev(now.end());
    };
    vector<optional<int>> out;
    for (auto& op : ops) {
        auto it = nodes.find(op.key);
        if (op.name == "get") {
            if (it == nodes.end()) { out.push_back(-1); continue; }
            touch(op.key);
            out.push_back(nodes[op.key].value);
        } else {
            if (it != nodes.end()) {
                it->second.value = op.value;
                touch(op.key);
            } else {
                if ((int)nodes.size() == cap) {
                    list<int>& low = buckets[minFreq];
                    int oldest = low.front();
                    low.pop_front();
                    if (low.empty()) buckets.erase(minFreq);
                    nodes.erase(oldest);
                }
                list<int>& one = buckets[1];
                one.push_back(op.key);
                nodes[op.key] = Entry{op.value, 1, prev(one.end())};
                minFreq = 1;
            }
            out.push_back(nullopt);
        }
    }
    return out;
}
