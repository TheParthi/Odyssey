string solve(string& n) {
    long long value = stoll(n);
    int bits = 0;
    while (bits < 63 && (value >> bits) > 0) bits++;
    for (int len = bits; len >= 3; len--) {
        long long lo = 2, hi = value - 1;
        while (lo <= hi) {
            long long mid = lo + (hi - lo) / 2;
            long long sum = 0;
            for (int t = 0; t < len && sum <= value; t++) {
                if (sum > (value - 1) / mid) { sum = value + 1; break; }
                sum = sum * mid + 1;
            }
            if (sum == value) return to_string(mid);
            if (sum < value) lo = mid + 1; else hi = mid - 1;
        }
    }
    return to_string(value - 1);
}
