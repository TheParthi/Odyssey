int solve(vector<int>& boxes, vector<int>& warehouse) {
    vector<int> b = boxes;
    sort(b.begin(), b.end());
    int n = warehouse.size();
    for (int k = min((int)b.size(), n); k > 0; k--) {
        bool ok = true;
        for (int t = 0; t < k && ok; t++) {
            int cap = warehouse[0];
            for (int r = 1; r <= k - 1 - t; r++) cap = min(cap, warehouse[r]);
            if (b[t] > cap) ok = false;
        }
        if (ok) return k;
    }
    return 0;
}
