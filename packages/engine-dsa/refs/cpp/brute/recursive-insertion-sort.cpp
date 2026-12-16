static void insertStep(vector<int>& a, size_t i) {
    if (i >= a.size()) return;
    for (size_t j = i; j > 0 && a[j - 1] > a[j]; j--) swap(a[j - 1], a[j]);
    insertStep(a, i + 1);
}

vector<int> solve(vector<int>& nums) {
    vector<int> a = nums;
    insertStep(a, 1);
    return a;
}
