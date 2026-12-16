class MyHashMap {
    vector<pair<int, int>> pairs;

public:
    void put(int key, int value) {
        for (auto& p : pairs) {
            if (p.first == key) { p.second = value; return; }
        }
        pairs.push_back({key, value});
    }

    int get(int key) {
        for (auto& p : pairs) if (p.first == key) return p.second;
        return -1;
    }

    void remove(int key) {
        for (size_t i = 0; i < pairs.size(); i++) {
            if (pairs[i].first == key) { pairs.erase(pairs.begin() + i); return; }
        }
    }
};

vector<int> solve(vector<Op>& ops) {
    MyHashMap map;
    vector<int> out;
    for (auto& op : ops) {
        if (op.op == "put") map.put(op.a1, op.a2);
        else if (op.op == "get") out.push_back(map.get(op.a1));
        else map.remove(op.a1);
    }
    return out;
}
