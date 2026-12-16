int solve(vector<int>& nums) {
    int n = nums.size();
    vector<int> len(n, 1);
    vector<long long> cnt(n, 1);
    int best = 0;
    for (int i = 0; i < n; i++) {
        for (int j = 0; j < i; j++) {
            if (nums[j] < nums[i]) {
                if (len[j] + 1 > len[i]) {
                    len[i] = len[j] + 1;
                    cnt[i] = cnt[j];
                } else if (len[j] + 1 == len[i]) {
                    cnt[i] += cnt[j];
                }
            }
        }
        best = max(best, len[i]);
    }
    long long total = 0;
    for (int i = 0; i < n; i++) if (len[i] == best) total += cnt[i];
    return (int)total;
}
