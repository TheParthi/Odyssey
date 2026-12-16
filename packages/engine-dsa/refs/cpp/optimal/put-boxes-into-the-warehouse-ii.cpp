int solve(vector<int>& boxes, vector<int>& warehouse) {
    int n = warehouse.size();
    vector<int> left(n), right(n), reach(n);
    left[0] = warehouse[0];
    for (int i = 1; i < n; i++) left[i] = min(left[i - 1], warehouse[i]);
    right[n - 1] = warehouse[n - 1];
    for (int i = n - 2; i >= 0; i--) right[i] = min(right[i + 1], warehouse[i]);
    for (int i = 0; i < n; i++) reach[i] = max(left[i], right[i]);
    sort(reach.begin(), reach.end());
    vector<int> small = boxes;
    sort(small.begin(), small.end());
    int b = 0;
    for (int i = 0; i < n && b < (int)small.size(); i++) if (small[b] <= reach[i]) b++;
    return b;
}
