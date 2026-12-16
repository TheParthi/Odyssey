int solve(vector<int>& nums, vector<vector<int>>& queries) {
    int n = nums.size();
    vector<int> diff(n + 1, 0);
    for (auto& q : queries) { diff[q[0] - 1]++; diff[q[1]]--; }
    vector<int> hits(n);
    int running = 0;
    for (int p = 0; p < n; p++) { running += diff[p]; hits[p] = running; }
    sort(hits.begin(), hits.end());
    vector<int> values = nums;
    sort(values.begin(), values.end());
    long long total = 0;
    for (int i = 0; i < n; i++) total += (long long)values[i] * hits[i];
    return (int)total;
}
