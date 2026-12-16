static long long rideLane(vector<int>& lane1, vector<int>& lane2, int i, int lane, int k) {
    long long v = lane == 0 ? lane1[i] : lane2[i];
    if (i == (int)lane1.size() - 1) return v;
    long long go = max(0LL, rideLane(lane1, lane2, i + 1, lane, k));
    if (k > 0) go = max(go, rideLane(lane1, lane2, i + 1, 1 - lane, k - 1));
    return v + go;
}

int solve(vector<int>& lane1, vector<int>& lane2) {
    long long best = LLONG_MIN;
    for (int s = 0; s < (int)lane1.size(); s++)
        best = max(best, max(rideLane(lane1, lane2, s, 0, 2), rideLane(lane1, lane2, s, 1, 1)));
    return (int)best;
}
