int solve(vector<int>& nums, int k) {
    if (k == 0) return nums.size();
    vector<int> a = nums;
    sort(a.begin(), a.end());
    int limit = a[a.size() - k];
    int count = 0;
    while (count < (int)a.size() && a[count] < limit) count++;
    return count;
}
