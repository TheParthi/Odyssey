int solve(vector<int>& nums, int k) {
    int n = nums.size();
    vector<int> vals = nums;
    sort(vals.begin(), vals.end());
    int m = vals.size();
    vector<int> tree(m + 1, 0);
    int count = 0, seen = 0;
    for (int i = n - 1; i >= 0; i--) {
        long long lim = (long long)nums[i] + k;
        int at = upper_bound(vals.begin(), vals.end(), lim, [](long long x, int v) { return x < v; }) - vals.begin();
        int le = 0;
        for (int t = at; t > 0; t -= t & -t) le += tree[t];
        count += seen - le;
        int pos = upper_bound(vals.begin(), vals.end(), nums[i]) - vals.begin();
        for (int t = pos; t <= m; t += t & -t) tree[t]++;
        seen++;
    }
    return count;
}
