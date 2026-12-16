static int pamF(const vector<int>& arr, int k, int i) {
    int n = arr.size();
    if (i == n) return 0;
    int best = 0, big = 0;
    for (int j = i; j < min(n, i + k); j++) {
        big = max(big, arr[j]);
        best = max(best, big * (j - i + 1) + pamF(arr, k, j + 1));
    }
    return best;
}

int solve(vector<int>& arr, int k) {
    return pamF(arr, k, 0);
}
