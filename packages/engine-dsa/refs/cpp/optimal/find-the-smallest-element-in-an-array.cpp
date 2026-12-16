int solve(vector<int>& arr) {
    int m = arr[0];
    for (size_t i = 1; i < arr.size(); i++) if (arr[i] < m) m = arr[i];
    return m;
}
