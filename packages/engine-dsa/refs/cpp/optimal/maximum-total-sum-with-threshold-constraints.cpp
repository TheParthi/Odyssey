int solve(vector<int>& nums, vector<int>& threshold) {
    int n = nums.size();
    vector<int> count(n + 2, 0);
    for (int t : threshold) count[t]++;
    int open = 0, stop = 1;
    while (stop <= n) {
        open += count[stop];
        if (open < stop) break;
        stop++;
    }
    long long total = 0;
    for (int i = 0; i < n; i++) if (threshold[i] <= stop) total += nums[i];
    return (int)total;
}
