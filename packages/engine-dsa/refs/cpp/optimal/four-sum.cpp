vector<vector<int>> solve(vector<int>& nums, int target) {
    vector<int> a = nums;
    sort(a.begin(), a.end());
    vector<vector<int>> out;
    int n = a.size();
    for (int i = 0; i < n - 3; i++) {
        if (i > 0 && a[i] == a[i - 1]) continue;
        for (int j = i + 1; j < n - 2; j++) {
            if (j > i + 1 && a[j] == a[j - 1]) continue;
            int lo = j + 1, hi = n - 1;
            while (lo < hi) {
                long long sum = (long long)a[i] + a[j] + a[lo] + a[hi];
                if (sum < target) lo++;
                else if (sum > target) hi--;
                else {
                    out.push_back({a[i], a[j], a[lo], a[hi]});
                    lo++;
                    hi--;
                    while (lo < hi && a[lo] == a[lo - 1]) lo++;
                }
            }
        }
    }
    return out;
}
