vector<int> solve(vector<int>& arr) {
    int n = arr.size();
    if (n == 0) return {};
    vector<int> len(n, 1), parent(n);
    for (int i = 0; i < n; i++) {
        parent[i] = i;
        for (int j = 0; j < i; j++) {
            if (arr[j] < arr[i] && len[j] + 1 > len[i]) {
                len[i] = len[j] + 1;
                parent[i] = j;
            }
        }
    }
    int end = 0;
    for (int i = 1; i < n; i++) if (len[i] > len[end]) end = i;
    vector<int> out{arr[end]};
    while (parent[end] != end) {
        end = parent[end];
        out.push_back(arr[end]);
    }
    reverse(out.begin(), out.end());
    return out;
}
