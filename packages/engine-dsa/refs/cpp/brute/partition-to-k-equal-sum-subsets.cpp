static bool placePKB(vector<int>& a, vector<int>& buckets, int target, int idx) {
    if (idx == (int)a.size()) return true;
    for (int b = 0; b < (int)buckets.size(); b++) {
        if (buckets[b] + a[idx] <= target) {
            buckets[b] += a[idx];
            bool done = placePKB(a, buckets, target, idx + 1);
            buckets[b] -= a[idx];
            if (done) return true;
        }
    }
    return false;
}

bool solve(vector<int>& nums, int k) {
    int total = 0, mx = 0;
    for (int x : nums) { total += x; mx = max(mx, x); }
    if (total % k != 0) return false;
    int target = total / k;
    if (mx > target) return false;
    vector<int> buckets(k, 0);
    return placePKB(nums, buckets, target, 0);
}
