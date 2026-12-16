static bool bpBeats(const array<int, 3>& u, const array<int, 3>& w) {
    return u[0] < w[0] || (u[0] == w[0] && (u[1] < w[1] || (u[1] == w[1] && u[2] < w[2])));
}

static array<int, 3> bpRec(vector<array<int, 3>>& pts, int lo, int hi) {
    if (hi - lo <= 1) return {1000000, -1, -1};
    int mid = (lo + hi) >> 1;
    int midX = pts[mid][0];
    array<int, 3> best = bpRec(pts, lo, mid);
    array<int, 3> right = bpRec(pts, mid, hi);
    if (bpBeats(right, best)) best = right;
    vector<array<int, 3>> strip;
    for (int k = lo; k < hi; k++) if (abs(pts[k][0] - midX) <= best[0]) strip.push_back(pts[k]);
    stable_sort(strip.begin(), strip.end(), [](const array<int, 3>& s, const array<int, 3>& t) { return s[1] < t[1]; });
    for (size_t a = 0; a < strip.size(); a++) {
        for (size_t b = a + 1; b < strip.size(); b++) {
            if (strip[b][1] - strip[a][1] > best[0]) break;
            int d = abs(strip[a][0] - strip[b][0]) + strip[b][1] - strip[a][1];
            array<int, 3> cand = {d, min(strip[a][2], strip[b][2]), max(strip[a][2], strip[b][2])};
            if (bpBeats(cand, best)) best = cand;
        }
    }
    return best;
}

vector<int> solve(vector<int>& nums1, vector<int>& nums2) {
    int n = nums1.size();
    map<pair<int, int>, int> seen;
    vector<int> dup;
    for (int j = 0; j < n; j++) {
        auto key = make_pair(nums1[j], nums2[j]);
        auto it = seen.find(key);
        if (it != seen.end()) {
            if (dup.empty() || it->second < dup[0]) dup = {it->second, j};
        } else seen[key] = j;
    }
    if (!dup.empty()) return dup;
    vector<array<int, 3>> pts;
    for (int k = 0; k < n; k++) pts.push_back({nums1[k], nums2[k], k});
    stable_sort(pts.begin(), pts.end(), [](const array<int, 3>& s, const array<int, 3>& t) { return s[0] < t[0]; });
    array<int, 3> res = bpRec(pts, 0, n);
    return {res[1], res[2]};
}
