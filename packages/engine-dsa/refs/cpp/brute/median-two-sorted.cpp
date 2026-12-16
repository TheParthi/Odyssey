double solve(vector<int>& arr1, vector<int>& arr2) {
    vector<int> merged;
    size_t i = 0, j = 0;
    while (i < arr1.size() || j < arr2.size()) {
        if (j >= arr2.size() || (i < arr1.size() && arr1[i] <= arr2[j])) merged.push_back(arr1[i++]);
        else merged.push_back(arr2[j++]);
    }
    int n = merged.size();
    if (n % 2 == 1) return merged[(n - 1) / 2];
    return ((double)merged[n / 2 - 1] + merged[n / 2]) / 2;
}
