vector<int> solve(vector<int>& heights, int volume, int k) {
    vector<int> h = heights;
    for (int drop = 0; drop < volume; drop++) {
        int spot = k;
        for (int p = k - 1; p >= 0; p--) {
            bool ok = true;
            for (int q = p; q < k; q++) if (h[q] > h[q + 1]) ok = false;
            if (ok && h[p] < h[spot]) spot = p;
        }
        if (spot == k) {
            for (int p = k + 1; p < (int)h.size(); p++) {
                bool ok = true;
                for (int q = k; q < p; q++) if (h[q + 1] > h[q]) ok = false;
                if (ok && h[p] < h[spot]) spot = p;
            }
        }
        h[spot]++;
    }
    return h;
}
