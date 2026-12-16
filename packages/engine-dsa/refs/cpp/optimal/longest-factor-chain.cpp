static int lfcChain(int v, unordered_map<int, int>& memo) {
    auto it = memo.find(v);
    if (it != memo.end()) return it->second;
    long long x = v;
    int len = 0;
    while (x > 2) {
        long long count = 0;
        for (long long d = 1; d * d <= x; d++) if (x % d == 0) count += d * d == x ? 1 : 2;
        x = count;
        len++;
    }
    memo[v] = len;
    return len;
}

vector<int> solve(vector<int>& nums, vector<Query>& queries) {
    unordered_map<int, int> memo;
    auto cmp = [](const pair<int, int>& a, const pair<int, int>& b) { return a.first != b.first ? a.first < b.first : a.second > b.second; };
    priority_queue<pair<int, int>, vector<pair<int, int>>, decltype(cmp)> heap(cmp);
    for (int v : nums) heap.push({lfcChain(v, memo), v});
    vector<int> out;
    for (auto& q : queries) {
        if (q.op == "+") heap.push({lfcChain(q.a1, memo), q.a1});
        else if (q.op == "?") out.push_back(heap.top().second);
        else heap.pop();
    }
    return out;
}
