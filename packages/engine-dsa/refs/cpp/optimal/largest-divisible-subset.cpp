vector<int> solve(vector<int>& nums) {
    vector<int> a = nums;
    sort(a.begin(), a.end());
    int n = a.size();
    if (n == 0) return {};
    vector<int> size(n, 1), parent(n);
    int end = 0;
    for (int i = 0; i < n; i++) {
        parent[i] = i;
        for (int j = 0; j < i; j++) {
            if (a[i] % a[j] == 0 && size[j] + 1 > size[i]) {
                size[i] = size[j] + 1;
                parent[i] = j;
            }
        }
        if (size[i] > size[end]) end = i;
    }
    vector<int> out{a[end]};
    while (parent[end] != end) {
        end = parent[end];
        out.push_back(a[end]);
    }
    reverse(out.begin(), out.end());
    return out;
}
