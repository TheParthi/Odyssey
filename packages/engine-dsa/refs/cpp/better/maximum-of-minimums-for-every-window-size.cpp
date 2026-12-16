vector<int> solve(vector<int>& arr) {
    int n = arr.size();
    vector<int> ans(n, 0);
    for (int s = 0; s < n; s++) {
        int low = arr[s];
        for (int e = s; e < n; e++) {
            low = min(low, arr[e]);
            ans[e - s] = max(ans[e - s], low);
        }
    }
    return ans;
}
