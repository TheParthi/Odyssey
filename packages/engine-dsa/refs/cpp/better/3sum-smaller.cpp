int solve(vector<int>& nums, int target) {
    vector<int> a = nums;
    sort(a.begin(), a.end());
    int count = 0, n = a.size();
    for (int i = 0; i < n; i++)
        for (int j = i + 1; j < n; j++) {
            int limit = target - a[i] - a[j];
            int lo = j + 1, hi = n;
            while (lo < hi) {
                int mid = (lo + hi) / 2;
                if (a[mid] < limit) lo = mid + 1;
                else hi = mid;
            }
            count += lo - j - 1;
        }
    return count;
}
