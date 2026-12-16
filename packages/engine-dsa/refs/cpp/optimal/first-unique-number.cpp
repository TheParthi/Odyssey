vector<int> solve(vector<int>& nums, vector<Op>& ops) {
    unordered_map<int, int> count;
    vector<int> q;
    size_t head = 0;
    auto add = [&](int v) { if (count[v]++ == 0) q.push_back(v); };
    for (int x : nums) add(x);
    vector<int> out;
    for (auto& o : ops) {
        if (o.op == "show") {
            while (head < q.size() && count[q[head]] > 1) head++;
            out.push_back(head < q.size() ? q[head] : -1);
        } else add(o.a1);
    }
    return out;
}
