bool solve(vector<int>& nums) {
    vector<int> a = nums;
    sort(a.begin(), a.end());
    for (size_t i = 1; i < a.size(); i++) {
        if ((long long)a[i] != (long long)a[i - 1] + 1) {
            return false;
        }
    }
    return true;
}
