int solve(vector<int>& nums) {
    int n = nums.size();
    int mx = 0;
    for (int v : nums) mx = max(mx, v);
    int B = 1;
    while ((mx >> B) > 0) B++;
    vector<int> left(n), last(B, -1);
    unordered_map<int, int> lastSame;
    for (int p = 0; p < n; p++) {
        auto it = lastSame.find(nums[p]);
        int wall = it == lastSame.end() ? -1 : it->second;
        for (int b = 0; b < B; b++) {
            if (((nums[p] >> b) & 1) == 0) wall = max(wall, last[b]);
            else last[b] = p;
        }
        left[p] = wall;
        lastSame[nums[p]] = p;
    }
    vector<int> next(B, n);
    long long total = 0;
    for (int p = n - 1; p >= 0; p--) {
        int wall = n;
        for (int b = 0; b < B; b++) {
            if (((nums[p] >> b) & 1) == 0) wall = min(wall, next[b]);
            else next[b] = p;
        }
        total += (long long)(p - left[p]) * (wall - p);
    }
    return (int)total;
}
