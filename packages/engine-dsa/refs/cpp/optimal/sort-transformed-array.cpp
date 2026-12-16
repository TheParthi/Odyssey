vector<int> solve(vector<int>& nums, int a, int b, int c) {
    auto f = [&](int x) { return a * x * x + b * x + c; };
    int n = nums.size();
    vector<int> out(n, 0);
    int i = 0, j = n - 1, k = a >= 0 ? n - 1 : 0;
    while (i <= j) {
        int fi = f(nums[i]), fj = f(nums[j]);
        if (a >= 0) {
            if (fi >= fj) { out[k] = fi; i++; }
            else { out[k] = fj; j--; }
            k--;
        } else {
            if (fi <= fj) { out[k] = fi; i++; }
            else { out[k] = fj; j--; }
            k++;
        }
    }
    return out;
}
