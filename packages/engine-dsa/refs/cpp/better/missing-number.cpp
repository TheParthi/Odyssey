int solve(vector<int>& nums) {
    int n = nums.size();
    vector<bool> seen(n + 1, false);
    for (int x : nums) seen[x] = true;
    int v = 0;
    while (v <= n && seen[v]) v++;
    return v;
}
