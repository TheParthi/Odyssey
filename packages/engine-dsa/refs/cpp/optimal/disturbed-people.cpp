int solve(vector<int>& nums) {
    vector<int> a = nums;
    int count = 0;
    for (int i = 1; i + 1 < (int)a.size(); i++) {
        if (a[i] == 0 && a[i - 1] == 1 && a[i + 1] == 1) { a[i + 1] = 0; count++; }
    }
    return count;
}
