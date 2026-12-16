static long long goMsis(vector<int>& arr, int i, int prev) {
    if (i == (int)arr.size()) return 0;
    long long best = goMsis(arr, i + 1, prev);
    if (prev == -1 || arr[prev] < arr[i]) best = max(best, arr[i] + goMsis(arr, i + 1, i));
    return best;
}

int solve(vector<int>& arr) {
    return (int)goMsis(arr, 0, -1);
}
