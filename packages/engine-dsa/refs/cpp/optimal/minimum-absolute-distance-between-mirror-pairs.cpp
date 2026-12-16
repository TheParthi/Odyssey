static long long revMirror(long long x) {
    long long r = 0;
    while (x > 0) { r = r * 10 + x % 10; x /= 10; }
    return r;
}
int solve(vector<int>& nums) {
    unordered_map<long long, int> want;
    int best = -1;
    for (int j = 0; j < (int)nums.size(); j++) {
        auto it = want.find(nums[j]);
        if (it != want.end()) {
            int d = j - it->second;
            if (best == -1 || d < best) best = d;
        }
        want[revMirror(nums[j])] = j;
    }
    return best;
}
