vector<bool> solve(vector<Op>& ops) {
    unordered_map<string, int> next;
    vector<bool> out;
    for (auto& o : ops) {
        auto it = next.find(o.a1);
        int nx = it == next.end() ? 0 : it->second;
        if (o.a0 < nx) out.push_back(false);
        else { next[o.a1] = o.a0 + 10; out.push_back(true); }
    }
    return out;
}
