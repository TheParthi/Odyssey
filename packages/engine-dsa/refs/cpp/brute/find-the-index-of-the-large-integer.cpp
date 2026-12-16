int solve(vector<int>& arr) {
    int n = (int) arr.size();
    int i = 1;
    int cmp = (arr[1] > arr[0]) - (arr[1] < arr[0]);
    while (cmp == 0 && i < n - 1) {
        i++;
        cmp = (arr[i] > arr[0]) - (arr[i] < arr[0]);
    }
    if (cmp > 0) {
        return i;
    }
    return 0;
}
