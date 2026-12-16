struct TwoSum {
    unordered_map<long long, int> count;
    void add(int number) { count[number]++; }
    bool find(int value) {
        for (auto& [x, c] : count) {
            long long y = (long long)value - x;
            if (y != x && count.count(y)) return true;
            if (y == x && c >= 2) return true;
        }
        return false;
    }
};

vector<bool> solve(vector<Op>& ops) {
    TwoSum sums;
    vector<bool> out;
    for (auto& o : ops) {
        if (o.op == "add") sums.add(o.a1);
        else out.push_back(sums.find(o.a1));
    }
    return out;
}
