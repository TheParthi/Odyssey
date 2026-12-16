static int bitBest(const vector<int>& arr, int i, long long last, bool down) {
    if (i == (int)arr.size()) return 0;
    int skip = bitBest(arr, i + 1, last, down);
    int up = !down && arr[i] > last ? 1 + bitBest(arr, i + 1, arr[i], false) : 0;
    int fall = arr[i] < last ? 1 + bitBest(arr, i + 1, arr[i], true) : 0;
    return max(skip, max(up, fall));
}

int solve(vector<int>& arr) {
    return bitBest(arr, 0, LLONG_MIN, false);
}
