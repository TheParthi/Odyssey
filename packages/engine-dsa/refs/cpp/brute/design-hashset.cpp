class MyHashSet {
    vector<int> keys;

public:
    void add(int key) {
        if (!contains(key)) keys.push_back(key);
    }

    void remove(int key) {
        auto it = find(keys.begin(), keys.end(), key);
        if (it != keys.end()) keys.erase(it);
    }

    bool contains(int key) {
        for (int k : keys) if (k == key) return true;
        return false;
    }
};

vector<bool> solve(vector<Op>& ops) {
    MyHashSet set;
    vector<bool> out;
    for (auto& op : ops) {
        if (op.op == "add") set.add(op.a1);
        else if (op.op == "remove") set.remove(op.a1);
        else out.push_back(set.contains(op.a1));
    }
    return out;
}
