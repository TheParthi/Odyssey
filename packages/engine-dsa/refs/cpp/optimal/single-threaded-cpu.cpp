vector<int> solve(vector<vector<int>>& tasks) {
    int n = tasks.size();
    vector<int> idx(n);
    iota(idx.begin(), idx.end(), 0);
    sort(idx.begin(), idx.end(), [&](int a, int b) { return tasks[a][0] != tasks[b][0] ? tasks[a][0] < tasks[b][0] : a < b; });
    priority_queue<pair<long long, int>, vector<pair<long long, int>>, greater<pair<long long, int>>> ready;
    vector<int> order;
    long long clock = 1;
    int p = 0;
    while ((int)order.size() < n) {
        while (p < n && tasks[idx[p]][0] <= clock) { ready.push({tasks[idx[p]][1], idx[p]}); p++; }
        if (ready.empty()) { clock = max(clock, (long long)tasks[idx[p]][0]); continue; }
        auto [d, t] = ready.top(); ready.pop();
        order.push_back(t);
        clock += d;
    }
    return order;
}
