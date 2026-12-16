bool solve(vector<int>& arr, int k) {
    for (size_t i = 0; i < arr.size(); i++)
        for (size_t j = i + 1; j < arr.size(); j++) if (arr[i] == arr[j] && (int)(j - i) <= k) return true;
    return false;
}
