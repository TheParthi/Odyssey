int solve(int height, vector<int>& positions, string& directions) {
    map<long long, long long> change;
    long long area = 0, slope = 0, h = height;
    for (int i = 0; i < (int)positions.size(); i++) {
        long long p = positions[i];
        area += p;
        if (directions[i] == 'U') {
            slope += 1;
            change[h - p] -= 2;
            change[2 * h - p] += 2;
        } else {
            slope -= 1;
            change[p] += 2;
            change[h + p] -= 2;
        }
    }
    long long best = area, prev = 0;
    for (auto& [t, d] : change) {
        area += slope * (t - prev);
        if (area > best) best = area;
        slope += d;
        prev = t;
    }
    return (int)best;
}
