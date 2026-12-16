vector<int> solve(vector<int>& arr, vector<int>& indices) {
    int n = arr.size();
    int size = *max_element(arr.begin(), arr.end());
    vector<int> bit(size + 1, 0), greater(n, 0);
    for (int i = n - 1; i >= 0; i--) {
        int atMost = 0;
        for (int v = arr[i]; v > 0; v -= v & -v) atMost += bit[v];
        greater[i] = (n - 1 - i) - atMost;
        for (int v = arr[i]; v <= size; v += v & -v) bit[v]++;
    }
    vector<int> out;
    for (int q : indices) out.push_back(greater[q]);
    return out;
}
