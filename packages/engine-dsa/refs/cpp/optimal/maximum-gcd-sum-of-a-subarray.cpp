static int gcdInt(int a, int b) {
    while (b != 0) { int t = a % b; a = b; b = t; }
    return a;
}

int solve(vector<int>& nums, int k) {
    int n = nums.size();
    vector<long long> pre(n + 1, 0);
    for (int i = 0; i < n; i++) pre[i + 1] = pre[i] + nums[i];
    long long best = 0;
    vector<pair<int, int>> groups;
    for (int i = 0; i < n; i++) {
        vector<pair<int, int>> next;
        for (auto& [s, v] : groups) {
            int g = gcdInt(v, nums[i]);
            if (next.empty() || next.back().second != g) next.push_back({s, g});
        }
        if (next.empty() || next.back().second != nums[i]) next.push_back({i, nums[i]});
        groups = next;
        for (auto& [s, v] : groups) if (i - s + 1 >= k) best = max(best, (pre[i + 1] - pre[s]) * v);
    }
    return (int)best;
}
