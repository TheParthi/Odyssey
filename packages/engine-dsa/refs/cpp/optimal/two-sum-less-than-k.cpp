int solve(vector<int>& nums, int k) {
    vector<int> a = nums;
    sort(a.begin(), a.end());
    int lo = 0, hi = (int)a.size() - 1, best = -1;
    while (lo < hi) {
        int sum = a[lo] + a[hi];
        if (sum < k) {
            best = max(best, sum);
            lo++;
        } else {
            hi--;
        }
    }
    return best;
}
