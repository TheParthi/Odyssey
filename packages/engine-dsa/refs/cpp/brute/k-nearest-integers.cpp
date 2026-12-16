vector<int> solve(vector<int>& arr, int k, int x) {
    int n = arr.size();
    vector<bool> used(n, false);
    vector<int> out;
    for (int r = 0; r < k; r++) {
        int best = -1;
        for (int j = 0; j < n; j++) {
            if (used[j]) continue;
            if (best == -1) { best = j; continue; }
            long long dj = llabs((long long)arr[j] - x), db = llabs((long long)arr[best] - x);
            if (dj < db || (dj == db && arr[j] < arr[best])) best = j;
        }
        used[best] = true;
        out.push_back(arr[best]);
    }
    sort(out.begin(), out.end());
    return out;
}
