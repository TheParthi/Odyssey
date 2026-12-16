vector<int> solve(vector<int>& nums) {
    int n = nums.size();
    vector<int> f(n, 0);
    unordered_map<int, int> best;
    int start = 0;
    for (int i = n - 1; i >= 0; i--) {
        auto it = best.find(nums[i] + 1);
        f[i] = 1 + (it == best.end() ? 0 : it->second);
        best[nums[i]] = max(best[nums[i]], f[i]);
        if (f[i] >= f[start]) start = i;
    }
    vector<int> picked = {start + 1};
    int cur = start;
    for (int j = start + 1; j < n; j++)
        if (nums[j] == nums[cur] + 1 && f[j] == f[cur] - 1) { picked.push_back(j + 1); cur = j; }
    return picked;
}
