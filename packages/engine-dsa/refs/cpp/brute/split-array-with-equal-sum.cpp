bool solve(vector<int>& nums) {
    int n = nums.size();
    vector<long long> pre(n + 1, 0);
    for (int x = 0; x < n; x++) pre[x + 1] = pre[x] + nums[x];
    for (int i = 1; i < n; i++) {
        for (int j = i + 2; j < n; j++) {
            for (int k = j + 2; k < n - 1; k++) {
                long long a = pre[i];
                long long b = pre[j] - pre[i + 1];
                long long c = pre[k] - pre[j + 1];
                long long d = pre[n] - pre[k + 1];
                if (a == b && b == c && c == d) return true;
            }
        }
    }
    return false;
}
