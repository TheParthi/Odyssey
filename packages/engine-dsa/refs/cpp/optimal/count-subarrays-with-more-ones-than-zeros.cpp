int solve(vector<int>& nums) {
    const long long MOD = 1000000007;
    int n = nums.size();
    int sz = 2 * n + 2;
    vector<long long> tree(sz, 0);
    int prefix = n + 1;
    long long count = 0;
    for (int k = prefix; k < sz; k += k & -k) tree[k]++;
    for (int x : nums) {
        prefix += x == 1 ? 1 : -1;
        long long less = 0;
        for (int k = prefix - 1; k > 0; k -= k & -k) less += tree[k];
        count = (count + less) % MOD;
        for (int k = prefix; k < sz; k += k & -k) tree[k]++;
    }
    return (int)count;
}
