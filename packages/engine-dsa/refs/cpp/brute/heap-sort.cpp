vector<int> solve(vector<int>& nums) {
    vector<int> a(nums);
    for (int end = (int)a.size() - 1; end > 0; end--) {
        int m = 0;
        for (int k = 1; k <= end; k++) if (a[k] > a[m]) m = k;
        swap(a[m], a[end]);
    }
    return a;
}
