struct MyHashMap {
    static const int SIZE = 7;
    vector<vector<pair<int, int>>> buckets = vector<vector<pair<int, int>>>(SIZE);

    void put(int key, int value) {
        auto& bucket = buckets[key % SIZE];
        for (auto& p : bucket) {
            if (p.first == key) { p.second = value; return; }
        }
        bucket.push_back({key, value});
    }

    int get(int key) {
        for (auto& p : buckets[key % SIZE]) if (p.first == key) return p.second;
        return -1;
    }

    void remove(int key) {
        auto& bucket = buckets[key % SIZE];
        for (size_t i = 0; i < bucket.size(); i++) {
            if (bucket[i].first == key) { bucket.erase(bucket.begin() + i); return; }
        }
    }
};

vector<int> solve(vector<Op>& ops) {
    MyHashMap m;
    vector<int> out;
    for (auto& op : ops) {
        if (op.op == "put") m.put(op.a1, op.a2);
        else if (op.op == "get") out.push_back(m.get(op.a1));
        else m.remove(op.a1);
    }
    return out;
}
