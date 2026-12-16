int solve(vector<int>& arr) {
    unordered_set<long long> present(arr.begin(), arr.end());
    int count = 0;
    for (int x : arr) if (present.count((long long)x + 1)) count++;
    return count;
}
