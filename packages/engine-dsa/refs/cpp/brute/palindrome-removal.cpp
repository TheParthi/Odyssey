static int fPRB(vector<int>& a, int i, int j) {
    if (i > j) return 0;
    int best = 1 + fPRB(a, i + 1, j);
    if (i + 1 <= j && a[i] == a[i + 1]) best = min(best, 1 + fPRB(a, i + 2, j));
    for (int k = i + 2; k <= j; k++) if (a[i] == a[k]) best = min(best, fPRB(a, i + 1, k - 1) + fPRB(a, k + 1, j));
    return best;
}

int solve(vector<int>& arr) { return fPRB(arr, 0, (int)arr.size() - 1); }
