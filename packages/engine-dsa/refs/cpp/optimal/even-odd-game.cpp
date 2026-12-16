string solve(vector<int>& nums) {
    vector<int> a(nums);
    sort(a.rbegin(), a.rend());
    long long diff = 0;
    for (size_t i = 0; i < a.size(); i++) {
        if (i % 2 == 0 && a[i] % 2 == 0) diff += a[i];
        else if (i % 2 == 1 && a[i] % 2 != 0) diff -= a[i];
    }
    if (diff > 0) return "First";
    if (diff < 0) return "Second";
    return "Draw";
}
