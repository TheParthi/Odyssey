vector<int> solve(vector<int>& nums) {
    vector<int> a(nums);
    for (size_t i = 0; i < a.size(); i++) {
        size_t m = i;
        for (size_t j = i + 1; j < a.size(); j++)
            if (abs(a[j]) < abs(a[m]) || (abs(a[j]) == abs(a[m]) && a[j] < a[m])) m = j;
        swap(a[i], a[m]);
    }
    return a;
}
