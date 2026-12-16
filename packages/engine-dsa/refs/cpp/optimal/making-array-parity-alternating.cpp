vector<int> solve(vector<int>& nums) {
    const long long INF = LLONG_MAX / 4;
    long long ops = INF, range = INF;
    for (int start = 0; start < 2; start++) {
        long long lo = INF, hi = -INF, wrong = 0;
        for (int i = 0; i < (int)nums.size(); i++) {
            if (abs(nums[i] % 2) == (i + start) % 2) {
                lo = min(lo, (long long)nums[i]);
                hi = max(hi, (long long)nums[i]);
            } else wrong++;
        }
        long long low = lo, high = hi;
        bool stuck = false;
        for (int i = 0; i < (int)nums.size(); i++) {
            if (abs(nums[i] % 2) != (i + start) % 2) {
                low = min(low, (long long)nums[i] + 1);
                high = max(high, (long long)nums[i] - 1);
                stuck = stuck || (nums[i] == lo && nums[i] == hi);
            }
        }
        long long r = (stuck && high == low) ? 1 : high - low;
        if (wrong < ops) { ops = wrong; range = r; }
        else if (wrong == ops) range = min(range, r);
    }
    return {(int)ops, (int)range};
}
