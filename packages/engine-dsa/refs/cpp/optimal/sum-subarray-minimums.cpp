int solve(vector<int>& arr) {
    const long long MOD = 1000000007LL;
    int n = arr.size();
    vector<int> left(n), right(n), stack;
    for (int i = 0; i < n; i++) {
        while (!stack.empty() && arr[stack.back()] > arr[i]) stack.pop_back();
        left[i] = stack.empty() ? i + 1 : i - stack.back();
        stack.push_back(i);
    }
    stack.clear();
    for (int i = n - 1; i >= 0; i--) {
        while (!stack.empty() && arr[stack.back()] >= arr[i]) stack.pop_back();
        right[i] = stack.empty() ? n - i : stack.back() - i;
        stack.push_back(i);
    }
    long long total = 0;
    for (int i = 0; i < n; i++) total = (total + (long long)arr[i] * left[i] % MOD * right[i]) % MOD;
    return (int)total;
}
