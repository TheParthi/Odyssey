vector<vector<int>> solve(vector<int>& nums) {
    vector<int> a = nums;
    sort(a.begin(), a.end());
    vector<vector<int>> out;
    int n = a.size();
    for (int i = 0; i < n - 2; i++) {
        if (i > 0 && a[i] == a[i - 1]) continue;
        int lo = i + 1, hi = n - 1;
        while (lo < hi) {
            long long sum = (long long)a[i] + a[lo] + a[hi];
            if (sum < 0) lo++;
            else if (sum > 0) hi--;
            else {
                out.push_back({a[i], a[lo], a[hi]});
                lo++;
                hi--;
                while (lo < hi && a[lo] == a[lo - 1]) lo++;
            }
        }
    }
    return out;
}
