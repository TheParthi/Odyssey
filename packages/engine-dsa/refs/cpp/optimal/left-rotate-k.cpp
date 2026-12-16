void reverseRange(vector<int>& a, int i, int j) {
    while (i < j) swap(a[i++], a[j--]);
}

vector<int> solve(vector<int>& nums, int k) {
    int n = nums.size();
    if (n == 0) return nums;
    k %= n;
    reverseRange(nums, 0, k - 1);
    reverseRange(nums, k, n - 1);
    reverseRange(nums, 0, n - 1);
    return nums;
}
