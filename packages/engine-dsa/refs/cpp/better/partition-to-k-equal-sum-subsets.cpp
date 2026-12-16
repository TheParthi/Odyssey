static bool placePKM(vector<int>& a, vector<int>& buckets, int target, int idx) {
    if (idx == (int)a.size()) return true;
    for (int b = 0; b < (int)buckets.size(); b++) {
        if (b > 0 && buckets[b] == buckets[b - 1]) continue;
        if (buckets[b] + a[idx] <= target) {
            buckets[b] += a[idx];
            bool done = placePKM(a, buckets, target, idx + 1);
            buckets[b] -= a[idx];
            if (done) return true;
        }
    }
    return false;
}

bool solve(vector<int>& nums, int k) {
    int total = 0;
    for (int x : nums) total += x;
    if (total % k != 0) return false;
    int target = total / k;
    vector<int> a = nums;
    sort(a.rbegin(), a.rend());
    if (a[0] > target) return false;
    vector<int> buckets(k, 0);
    return placePKM(a, buckets, target, 0);
}
