vector<int> solve(int n, int m) {
    long long low = (long long)n * n, high = -1;
    int count = 0;
    function<void(long long, long long, long long)> split = [&](long long left, long long smallest, long long pairs) {
        if (count == m) {
            if (left == 0) { low = min(low, pairs); high = max(high, pairs); }
            return;
        }
        for (long long s = smallest; s * (m - count) <= left; s++) {
            count++;
            split(left - s, s, pairs + s * (s - 1) / 2);
            count--;
        }
    };
    split(n, 1, 0);
    return {(int)low, (int)high};
}
