vector<int> solve(vector<int>& nums) {
    int n = nums.size();
    vector<int> f(n, 1);
    for (int i = n - 1; i >= 0; i--)
        for (int j = i + 1; j < n; j++)
            if (nums[j] == nums[i] + 1 && f[j] + 1 > f[i]) f[i] = f[j] + 1;
    int start = 0;
    for (int i = 1; i < n; i++) if (f[i] > f[start]) start = i;
    vector<int> picked = {start + 1};
    int cur = start;
    for (int j = start + 1; j < n; j++)
        if (nums[j] == nums[cur] + 1 && f[j] == f[cur] - 1) { picked.push_back(j + 1); cur = j; }
    return picked;
}
