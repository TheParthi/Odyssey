int solve(vector<int>& sensor1, vector<int>& sensor2) {
    int n = (int)sensor1.size();
    bool fits1 = false, fits2 = false;
    for (int d = 0; d < n; d++) {
        bool ok1 = sensor1[n - 1] != sensor2[d];
        bool ok2 = sensor2[n - 1] != sensor1[d];
        for (int j = 0; j < n - 1; j++) {
            int from = j < d ? j : j + 1;
            if (sensor1[j] != sensor2[from]) ok1 = false;
            if (sensor2[j] != sensor1[from]) ok2 = false;
        }
        if (ok1) fits1 = true;
        if (ok2) fits2 = true;
    }
    if (fits1 && !fits2) return 1;
    if (fits2 && !fits1) return 2;
    return -1;
}
