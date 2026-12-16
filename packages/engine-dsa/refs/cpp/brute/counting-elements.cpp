int solve(vector<int>& arr) {
    int count = 0;
    int n = arr.size();
    for (int i = 0; i < n; i++) {
        for (int j = 0; j < n; j++) {
            if ((long long)arr[j] == (long long)arr[i] + 1) {
                count++;
                break;
            }
        }
    }
    return count;
}
