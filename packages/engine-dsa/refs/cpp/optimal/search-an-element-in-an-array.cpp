int solve(vector<int>& arr, int k) {
    for (int i = 0; i < (int)arr.size(); i++) if (arr[i] == k) return i;
    return -1;
}
