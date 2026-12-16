int solve(vector<int>& nums, int target) {
    vector<int> a = nums;
    sort(a.begin(), a.end());
    int count = 0, n = a.size();
    for (int i = 0; i + 2 < n; i++) {
        int j = i + 1, k = n - 1;
        while (j < k) {
            if (a[i] + a[j] + a[k] < target) {
                count += k - j;
                j++;
            } else {
                k--;
            }
        }
    }
    return count;
}
