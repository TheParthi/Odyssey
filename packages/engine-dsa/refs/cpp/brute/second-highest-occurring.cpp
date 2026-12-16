int solve(vector<int>& nums) {
    int n = nums.size();
    vector<int> counts(n, 0);
    for (int i = 0; i < n; i++)
        for (int y : nums) if (y == nums[i]) counts[i]++;
    int top = INT_MIN;
    for (int c : counts) top = max(top, c);
    int second = INT_MIN;
    bool any = false;
    for (int c : counts) if (c < top) { any = true; second = max(second, c); }
    if (!any) return -1;
    long long answer = LLONG_MAX;
    for (int i = 0; i < n; i++) if (counts[i] == second && nums[i] < answer) answer = nums[i];
    return (int)answer;
}
