vector<int> solve(vector<int>& arr) {
    vector<int> a = arr;
    bool changed = true;
    while (changed) {
        changed = false;
        int prev = a[0];
        for (int i = 1; i + 1 < (int)a.size(); i++) {
            int old = a[i];
            if (old < prev && old < a[i + 1]) { a[i]++; changed = true; }
            else if (old > prev && old > a[i + 1]) { a[i]--; changed = true; }
            prev = old;
        }
    }
    return a;
}
