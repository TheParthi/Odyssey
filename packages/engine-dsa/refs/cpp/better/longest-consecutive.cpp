int solve(vector<int>& nums) {
    vector<int> a = nums;
    sort(a.begin(), a.end());
    int best = 1, len = 1;
    for (int i = 1; i < (int)a.size(); i++) {
        if (a[i] == a[i - 1]) continue;
        len = (long long)a[i] == (long long)a[i - 1] + 1 ? len + 1 : 1;
        best = max(best, len);
    }
    return best;
}
