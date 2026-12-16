static int pamF(const vector<int>& arr, int k, vector<int>& memo, int i) {
    int n = arr.size();
    if (i == n) return 0;
    if (memo[i] != -1) return memo[i];
    int best = 0, big = 0;
    for (int j = i; j < min(n, i + k); j++) {
        big = max(big, arr[j]);
        best = max(best, big * (j - i + 1) + pamF(arr, k, memo, j + 1));
    }
    return memo[i] = best;
}

int solve(vector<int>& arr, int k) {
    vector<int> memo(arr.size(), -1);
    return pamF(arr, k, memo, 0);
}
