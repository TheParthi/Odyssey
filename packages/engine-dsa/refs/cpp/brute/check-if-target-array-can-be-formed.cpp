bool tryUpdates(size_t j, vector<int>& cur, const vector<int>& arr2, const vector<int>& updates) {
    if (j == updates.size()) return cur == arr2;
    for (size_t c = 0; c < cur.size(); c++) {
        int old = cur[c];
        cur[c] = updates[j];
        bool ok = tryUpdates(j + 1, cur, arr2, updates);
        cur[c] = old;
        if (ok) return true;
    }
    return false;
}

bool solve(vector<int>& arr1, vector<int>& arr2, vector<int>& updates) {
    vector<int> cur = arr1;
    return tryUpdates(0, cur, arr2, updates);
}
