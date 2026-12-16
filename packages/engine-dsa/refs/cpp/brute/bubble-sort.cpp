vector<int> solve(vector<int>& nums) {
    vector<int> a = nums;
    int n = a.size();
    for (int pass = 0; pass < n - 1; pass++)
        for (int k = 0; k < n - 1; k++)
            if (a[k] > a[k + 1]) swap(a[k], a[k + 1]);
    return a;
}
