int solve(vector<int>& nums, int k, int m) {
    int n = nums.size();
    unordered_map<int, vector<int>> pos;
    unordered_map<int, int> inBig, inSmall;
    int lo = 0, mid = 0;
    long long total = 0;
    for (int r = 0; r < n; r++) {
        int v = nums[r];
        pos[v].push_back(r);
        inBig[v]++;
        inSmall[v]++;
        while ((int)inBig.size() > k) {
            int u = nums[lo++];
            if (--inBig[u] == 0) inBig.erase(u);
        }
        while ((int)inSmall.size() > k - 1) {
            int u = nums[mid++];
            if (--inSmall[u] == 0) inSmall.erase(u);
        }
        if ((int)inBig.size() < k) continue;
        int limit = mid - 1;
        for (auto& [u, c] : inBig) {
            auto& p = pos[u];
            limit = min(limit, (int)p.size() >= m ? p[p.size() - m] : -1);
        }
        if (limit >= lo) total += limit - lo + 1;
    }
    return (int)total;
}
