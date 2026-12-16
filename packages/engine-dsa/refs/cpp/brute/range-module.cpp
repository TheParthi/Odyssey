class RangeModule {
    unordered_set<int> cells;

public:
    void addRange(int left, int right) {
        for (int x = left; x < right; x++) cells.insert(x);
    }

    void removeRange(int left, int right) {
        for (int x = left; x < right; x++) cells.erase(x);
    }

    bool queryRange(int left, int right) {
        for (int x = left; x < right; x++)
            if (!cells.count(x)) return false;
        return true;
    }
};

vector<bool> solve(vector<Op>& ops) {
    RangeModule rm;
    vector<bool> out;
    for (auto& o : ops) {
        if (o.op == "add") rm.addRange(o.a1, o.a2);
        else if (o.op == "remove") rm.removeRange(o.a1, o.a2);
        else out.push_back(rm.queryRange(o.a1, o.a2));
    }
    return out;
}
