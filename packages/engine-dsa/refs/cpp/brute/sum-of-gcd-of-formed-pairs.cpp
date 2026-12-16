static int gcdOf(int a, int b) {
    while (b > 0) {
        int t = a % b;
        a = b;
        b = t;
    }
    return a;
}

int solve(vector<int>& nums) {
    int n = nums.size();
    vector<int> pg(n);
    for (int i = 0; i < n; i++) {
        int mx = 0;
        for (int j = 0; j <= i; j++) mx = max(mx, nums[j]);
        pg[i] = gcdOf(nums[i], mx);
    }
    for (int x = 0; x < n; x++) {
        for (int y = x + 1; y < n; y++) {
            if (pg[y] < pg[x]) swap(pg[x], pg[y]);
        }
    }
    int sum = 0;
    for (int p = 0; p < n / 2; p++) sum += gcdOf(pg[p], pg[n - 1 - p]);
    return sum;
}
