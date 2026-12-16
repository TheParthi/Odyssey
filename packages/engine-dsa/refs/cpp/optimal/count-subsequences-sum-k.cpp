int solve(vector<int>& nums, int k) {
    vector<long long> ways(k + 1, 0);
    ways[0] = 1;
    for (int x : nums)
        for (int s = k; s >= x; s--) ways[s] += ways[s - x];
    return (int)ways[k];
}
