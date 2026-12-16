int solve(vector<int>& nums, int k) {
    const int B = 4;
    vector<int> kids{-1, -1}, cnt{0};
    int total = 0, p = 0;
    for (int i = 0; i <= (int)nums.size(); i++) {
        p = i == 0 ? 0 : p ^ nums[i - 1];
        int node = 0;
        for (int b = B - 1; b >= 0 && node != -1; b--) {
            int bit = (p >> b) & 1;
            if (((k >> b) & 1) == 0) {
                if (kids[2 * node + 1 - bit] != -1) total += cnt[kids[2 * node + 1 - bit]];
                node = kids[2 * node + bit];
            } else node = kids[2 * node + 1 - bit];
        }
        if (node != -1) total += cnt[node];
        node = 0;
        for (int b = B - 1; b >= 0; b--) {
            int bit = (p >> b) & 1;
            if (kids[2 * node + bit] == -1) { kids[2 * node + bit] = cnt.size(); kids.push_back(-1); kids.push_back(-1); cnt.push_back(0); }
            node = kids[2 * node + bit];
            cnt[node]++;
        }
    }
    return total;
}
