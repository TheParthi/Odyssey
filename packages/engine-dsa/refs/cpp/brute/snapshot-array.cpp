class SnapshotArray {
    vector<int> cur;
    vector<vector<int>> snaps;

public:
    SnapshotArray(int length) : cur(length, 0) {}

    void set(int index, int val) { cur[index] = val; }

    int snap() {
        snaps.push_back(cur);
        return (int)snaps.size() - 1;
    }

    int get(int index, int snapId) { return snaps[snapId][index]; }
};

vector<int> solve(int length, vector<Op>& ops) {
    SnapshotArray arr(length);
    vector<int> out;
    for (auto& o : ops) {
        if (o.op == "set") arr.set(*o.a1, *o.a2);
        else if (o.op == "snap") out.push_back(arr.snap());
        else out.push_back(arr.get(*o.a1, *o.a2));
    }
    return out;
}
