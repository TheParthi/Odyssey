vector<int> solve(vector<int>& arr) {
    int n = arr.size();
    vector<int> ans;
    for (int k = 1; k <= n; k++) {
        int best = 0;
        for (int s = 0; s + k <= n; s++) {
            int low = arr[s];
            for (int j = s + 1; j < s + k; j++) {
                if (arr[j] < low) low = arr[j];
            }
            if (low > best) best = low;
        }
        ans.push_back(best);
    }
    return ans;
}
