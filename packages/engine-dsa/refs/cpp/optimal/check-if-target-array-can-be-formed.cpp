bool solve(vector<int>& arr1, vector<int>& arr2, vector<int>& updates) {
    unordered_map<int, int> have;
    for (int u : updates) have[u]++;
    for (size_t i = 0; i < arr1.size(); i++) {
        if (arr1[i] != arr2[i]) {
            int left = have[arr2[i]] - 1;
            if (left < 0) return false;
            have[arr2[i]] = left;
        }
    }
    int last = updates.back();
    return find(arr2.begin(), arr2.end(), last) != arr2.end();
}
