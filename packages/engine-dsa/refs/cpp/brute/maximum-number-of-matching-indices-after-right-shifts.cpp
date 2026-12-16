int solve(vector<int>& nums1, vector<int>& nums2) {
    int n = nums1.size();
    vector<int> cur = nums1;
    int best = 0;
    for (int shift = 0; shift < n; shift++) {
        int match = 0;
        for (int i = 0; i < n; i++) {
            if (cur[i] == nums2[i]) {
                match++;
            }
        }
        best = max(best, match);
        vector<int> next(n);
        next[0] = cur[n - 1];
        for (int i = 0; i < n - 1; i++) {
            next[i + 1] = cur[i];
        }
        cur = next;
    }
    return best;
}
