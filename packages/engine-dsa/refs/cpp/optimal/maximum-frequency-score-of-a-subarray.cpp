static const long long MODF = 1000000007LL;

static long long pwF(long long b, long long e) {
    long long r = 1;
    b %= MODF;
    while (e > 0) {
        if (e & 1) r = r * b % MODF;
        b = b * b % MODF;
        e >>= 1;
    }
    return r;
}

int solve(vector<int>& nums, int k) {
    unordered_map<int, int> count;
    long long score = 0, best = 0;
    for (int i = 0; i < (int)nums.size(); i++) {
        if (i >= k) {
            int y = nums[i - k];
            int d = count[y];
            long long loss = d == 1 ? y % MODF : (pwF(y, d) - pwF(y, d - 1) + MODF) % MODF;
            score = ((score - loss) % MODF + MODF) % MODF;
            if (d == 1) count.erase(y);
            else count[y] = d - 1;
        }
        int x = nums[i];
        int c = count.count(x) ? count[x] : 0;
        long long gain = c == 0 ? x % MODF : (pwF(x, c + 1) - pwF(x, c) + MODF) % MODF;
        score = (score + gain) % MODF;
        count[x] = c + 1;
        if (i >= k - 1 && score > best) best = score;
    }
    return (int)best;
}
