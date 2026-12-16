int solve(vector<int>& nums) {
    vector<int> a = nums;
    sort(a.begin(), a.end());
    int n = (int)a.size();
    long long top = (long long)a[n - 1] * a[n - 2] * a[n - 3];
    long long mixed = (long long)a[0] * a[1] * a[n - 1];
    return (int)max(top, mixed);
}
