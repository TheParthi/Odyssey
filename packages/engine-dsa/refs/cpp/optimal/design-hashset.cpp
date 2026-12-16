struct MyHashSet {
    static const int SIZE = 5;
    vector<vector<int>> buckets = vector<vector<int>>(SIZE);

    void add(int key) {
        auto& b = buckets[key % SIZE];
        if (find(b.begin(), b.end(), key) == b.end()) b.push_back(key);
    }

    void remove(int key) {
        auto& b = buckets[key % SIZE];
        auto it = find(b.begin(), b.end(), key);
        if (it != b.end()) b.erase(it);
    }

    bool contains(int key) {
        auto& b = buckets[key % SIZE];
        return find(b.begin(), b.end(), key) != b.end();
    }
};

vector<bool> solve(vector<Op>& ops) {
    MyHashSet s;
    vector<bool> out;
    for (auto& op : ops) {
        if (op.op == "add") s.add(op.a1);
        else if (op.op == "remove") s.remove(op.a1);
        else out.push_back(s.contains(op.a1));
    }
    return out;
}
