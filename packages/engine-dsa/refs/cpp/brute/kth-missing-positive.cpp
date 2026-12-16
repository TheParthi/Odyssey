int solve(vector<int>& arr, int k) {
    int missing = 0;
    size_t i = 0;
    for (int x = 1;; x++) {
        if (i < arr.size() && arr[i] == x) i++;
        else if (++missing == k) return x;
    }
}
