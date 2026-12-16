int solve(vector<int>& arr) {
    vector<int> a = arr;
    sort(a.begin(), a.end());
    return a[0];
}
