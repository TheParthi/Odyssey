static int gcdPair(int a, int b) {
    while (b > 0) { int t = a % b; a = b; b = t; }
    return a;
}
int solve(vector<int>& nums) {
    int n = nums.size();
    vector<int> pg(n);
    int mx = 0;
    for (int i = 0; i < n; i++) {
        mx = max(mx, nums[i]);
        pg[i] = gcdPair(nums[i], mx);
    }
    sort(pg.begin(), pg.end());
    long long sum = 0;
    int lo = 0, hi = n - 1;
    while (lo < hi) sum += gcdPair(pg[lo++], pg[hi--]);
    return (int)sum;
}
