int solve(vector<int>& arr) {
    const long long MOD = 1000000007LL;
    long long total = 0;
    for (size_t i = 0; i < arr.size(); i++) {
        long long low = arr[i];
        for (size_t j = i; j < arr.size(); j++) {
            low = min(low, (long long)arr[j]);
            total = (total + low) % MOD;
        }
    }
    return (int)total;
}
