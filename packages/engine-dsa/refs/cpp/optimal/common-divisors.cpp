int solve(vector<int>& nums) {
    int top = *max_element(nums.begin(), nums.end());
    vector<int> cnt(top + 1, 0);
    for (int x : nums) cnt[x]++;
    int g = top + 1, hits = 0;
    while (hits < 2) {
        g--;
        hits = 0;
        for (int m = g; m <= top; m += g) hits += cnt[m];
    }
    return g;
}
