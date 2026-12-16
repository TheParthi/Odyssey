int solve(vector<int>& arrival, vector<int>& departure) {
    int most = 0, n = arrival.size();
    for (int i = 0; i < n; i++) {
        int here = 0;
        for (int j = 0; j < n; j++)
            if (arrival[j] <= arrival[i] && arrival[i] <= departure[j]) here++;
        most = max(most, here);
    }
    return most;
}
