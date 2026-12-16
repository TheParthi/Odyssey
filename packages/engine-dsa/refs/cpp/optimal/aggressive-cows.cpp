int solve(vector<int>& stalls, int cows) {
    vector<int> s = stalls;
    sort(s.begin(), s.end());
    int lo = 1, hi = s.back() - s[0];
    while (lo <= hi) {
        int mid = lo + (hi - lo) / 2;
        int placed = 1, last = s[0];
        for (size_t i = 1; i < s.size(); i++) {
            if (s[i] - last >= mid) { placed++; last = s[i]; }
        }
        if (placed >= cows) lo = mid + 1;
        else hi = mid - 1;
    }
    return hi;
}
