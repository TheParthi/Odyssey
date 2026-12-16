int solve(vector<int>& nums, int k) {
    unordered_map<long long, int> seen;
    seen[0] = 1;
    long long prefix = 0;
    int count = 0;
    for (int x : nums) {
        prefix += x;
        long long rem = ((prefix % k) + k) % k;
        count += seen[rem]++;
    }
    return count;
}
