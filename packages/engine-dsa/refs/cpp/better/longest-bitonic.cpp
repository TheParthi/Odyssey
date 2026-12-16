int solve(vector<int>& arr) {
    int n = arr.size();
    vector<int> inc(n, 1), dec(n, 1);
    for (int i = 0; i < n; i++)
        for (int j = 0; j < i; j++) if (arr[j] < arr[i]) inc[i] = max(inc[i], inc[j] + 1);
    for (int i = n - 1; i >= 0; i--)
        for (int j = n - 1; j > i; j--) if (arr[j] < arr[i]) dec[i] = max(dec[i], dec[j] + 1);
    int best = 0;
    for (int i = 0; i < n; i++) best = max(best, inc[i] + dec[i] - 1);
    return best;
}
