vector<int> solve(vector<int>& values, int left, int right) {
    int n = values.size();
    vector<int> next(n + 1);
    for (int i = 0; i < n; i++) next[i] = i + 1 < n ? i + 1 : -1;
    next[n] = 0;
    int before = n;
    for (int k = 1; k < left; k++) before = next[before];
    int first = next[before];
    for (int k = 0; k < right - left; k++) {
        int moved = next[first];
        next[first] = next[moved];
        next[moved] = next[before];
        next[before] = moved;
    }
    vector<int> out;
    for (int q = next[n]; q != -1; q = next[q]) out.push_back(values[q]);
    return out;
}
