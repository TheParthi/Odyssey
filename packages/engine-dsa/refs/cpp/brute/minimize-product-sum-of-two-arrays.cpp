static void placePSB(vector<int>& a, vector<int>& b, vector<bool>& used, int pos, long long sum, long long& best) {
    int n = a.size();
    if (pos == n) { best = min(best, sum); return; }
    for (int i = 0; i < n; i++) {
        if (used[i]) continue;
        used[i] = true;
        placePSB(a, b, used, pos + 1, sum + (long long)a[i] * b[pos], best);
        used[i] = false;
    }
}

int solve(vector<int>& nums1, vector<int>& nums2) {
    vector<bool> used(nums1.size(), false);
    long long best = LLONG_MAX;
    placePSB(nums1, nums2, used, 0, 0, best);
    return (int)best;
}
