static vector<int> ssA, ssTree;
static int ssN;

static int ssPick(int x, int y) {
    if (x == -1) return y;
    if (y == -1) return x;
    if (ssA[y] < ssA[x] || (ssA[y] == ssA[x] && y < x)) return y;
    return x;
}

static int ssFirstMin(int from) {
    int best = -1, l = from + ssN, r = 2 * ssN;
    while (l < r) {
        if (l & 1) { best = ssPick(best, ssTree[l]); l++; }
        if (r & 1) { r--; best = ssPick(best, ssTree[r]); }
        l >>= 1; r >>= 1;
    }
    return best;
}

static void ssRefresh(int pos) {
    for (int p = (pos + ssN) >> 1; p >= 1; p >>= 1) ssTree[p] = ssPick(ssTree[2 * p], ssTree[2 * p + 1]);
}

vector<int> solve(vector<int>& arr) {
    ssA = arr;
    ssN = arr.size();
    int n = ssN;
    long long comparisons = (long long)n * (n - 1) / 2;
    ssTree.assign(2 * n, -1);
    for (int p = 0; p < n; p++) ssTree[n + p] = p;
    for (int p = n - 1; p >= 1; p--) ssTree[p] = ssPick(ssTree[2 * p], ssTree[2 * p + 1]);
    int swaps = 0;
    for (int i = 0; i < n - 1; i++) {
        int m = ssFirstMin(i);
        if (m != i) {
            swap(ssA[i], ssA[m]);
            swaps++;
            ssRefresh(i);
            ssRefresh(m);
        }
    }
    return {(int)comparisons, swaps};
}
