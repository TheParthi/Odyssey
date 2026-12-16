int solve(vector<vector<int>>& lights) {
    long long lo = LLONG_MAX, hi = LLONG_MIN;
    for (auto& l : lights) {
        lo = min(lo, (long long)l[0] - l[1]);
        hi = max(hi, (long long)l[0] + l[1]);
    }
    int best = -1;
    long long answer = lo;
    for (long long x = lo; x <= hi; x++) {
        int bright = 0;
        for (auto& l : lights) if (llabs(x - l[0]) <= l[1]) bright++;
        if (bright > best) {
            best = bright;
            answer = x;
        }
    }
    return (int)answer;
}
