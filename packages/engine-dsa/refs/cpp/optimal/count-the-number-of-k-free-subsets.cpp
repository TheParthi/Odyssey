int solve(vector<int>& nums, int k) {
    vector<int> a = nums;
    sort(a.begin(), a.end(), [k](int x, int y) { return x % k != y % k ? x % k < y % k : x < y; });
    long long total = 1, inc = 0, exc = 1;
    for (size_t i = 0; i < a.size(); i++) {
        if (i > 0 && a[i] - a[i - 1] == k) {
            long long both = inc + exc;
            inc = exc;
            exc = both;
        } else {
            total *= inc + exc;
            inc = 1;
            exc = 1;
        }
    }
    return (int)(total * (inc + exc));
}
