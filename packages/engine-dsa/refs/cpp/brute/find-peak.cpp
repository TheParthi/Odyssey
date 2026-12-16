Result solve(vector<int>& arr) {
    int n = arr.size();
    for (int i = 0; i < n; i++) {
        bool leftOk = i == 0 || arr[i - 1] < arr[i];
        bool rightOk = i == n - 1 || arr[i] > arr[i + 1];
        if (leftOk && rightOk) return Result{arr, i};
    }
    return Result{arr, -1};
}
