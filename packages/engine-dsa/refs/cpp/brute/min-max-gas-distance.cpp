double solve(vector<int>& arr, int k) {
    vector<int> parts(arr.size() - 1, 1);
    for (int s = 0; s < k; s++) {
        size_t pick = 0;
        for (size_t i = 1; i < parts.size(); i++)
            if ((double)(arr[i + 1] - arr[i]) / parts[i] > (double)(arr[pick + 1] - arr[pick]) / parts[pick]) pick = i;
        parts[pick]++;
    }
    double best = 0;
    for (size_t i = 0; i < parts.size(); i++) best = max(best, (double)(arr[i + 1] - arr[i]) / parts[i]);
    return floor(best * 1e6 + 0.5) / 1e6;
}
