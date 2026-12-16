int solve(vector<int>& lane1, vector<int>& lane2) {
    int n = lane1.size();
    const long long NEG = LLONG_MIN / 4;
    long long next[2][3] = {{NEG, NEG, NEG}, {NEG, NEG, NEG}};
    long long best = NEG;
    for (int i = n - 1; i >= 0; i--) {
        long long cur[2][3];
        for (int lane = 0; lane < 2; lane++) {
            long long v = lane == 0 ? lane1[i] : lane2[i];
            for (int k = 0; k < 3; k++) {
                long long go = max(0LL, next[lane][k]);
                if (k > 0) go = max(go, next[1 - lane][k - 1]);
                cur[lane][k] = v + go;
            }
        }
        best = max(best, max(cur[0][2], cur[1][1]));
        for (int a = 0; a < 2; a++)
            for (int b = 0; b < 3; b++) next[a][b] = cur[a][b];
    }
    return (int)best;
}
