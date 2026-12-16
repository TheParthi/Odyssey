Result solve(int arity, vector<vector<int>>& groups) {
    vector<int> held, counts;
    for (auto& g : groups) {
        for (int x : g) held.push_back(x);
        counts.push_back(held.size());
        if ((int)held.size() >= arity) {
            int sum = 0;
            for (int x : held) sum += x;
            Result r;
            r.counts = counts;
            r.result = sum;
            return r;
        }
    }
    return Result();
}
