long long gameEdge(const vector<int>& arr, int l, int r) {
    if (l > r) return 0;
    long long takeLeft = arr[l] - gameEdge(arr, l + 1, r);
    long long takeRight = arr[r] - gameEdge(arr, l, r - 1);
    return max(takeLeft, takeRight);
}

int solve(vector<int>& arr) {
    long long total = 0;
    for (int x : arr) total += x;
    return (int) ((total + gameEdge(arr, 0, (int) arr.size() - 1)) / 2);
}
