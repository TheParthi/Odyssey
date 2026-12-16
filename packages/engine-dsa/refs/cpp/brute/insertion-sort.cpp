vector<int> solve(vector<int>& nums) {
    vector<int> a = nums;
    for (int i = 1; i < (int)a.size(); i++)
        for (int j = i; j > 0 && a[j - 1] > a[j]; j--) swap(a[j - 1], a[j]);
    return a;
}
