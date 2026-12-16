Result solve(int arity, vector<vector<int>>& groups) {
    vector<int> held, counts;
    for (size_t c = 0; c < groups.size(); c++) {
        vector<int> next;
        for (size_t k = 0; k < held.size(); k++) next.push_back(held[k]);
        for (size_t k = 0; k < groups[c].size(); k++) next.push_back(groups[c][k]);
        held = next;
        counts.push_back((int)held.size());
        if ((int)held.size() >= arity) {
            int sum = 0;
            for (int k = 0; k < arity; k++) sum += held[k];
            Result r;
            r.counts = counts;
            r.result = sum;
            return r;
        }
    }
    return Result();
}
