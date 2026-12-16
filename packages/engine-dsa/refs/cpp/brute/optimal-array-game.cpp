long long gameDiff(const vector<int>& arr, int i, int j) {
    if (i == j) return arr[i];
    long long left = arr[i] - gameDiff(arr, i + 1, j);
    long long right = arr[j] - gameDiff(arr, i, j - 1);
    return max(left, right);
}

int solve(vector<int>& arr) {
    return (int)gameDiff(arr, 0, arr.size() - 1);
}
