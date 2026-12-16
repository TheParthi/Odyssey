int solve(int n, int limit) {
    int count = 0;
    for (int x = 0; x <= min(n, limit); x++) {
        int rest = n - x;
        int lo = max(0, rest - limit);
        int hi = min(limit, rest);
        if (lo <= hi) count += hi - lo + 1;
    }
    return count;
}
