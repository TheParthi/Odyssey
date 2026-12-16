vector<int> solve(vector<int>& arr1, vector<int>& arr2, vector<int>& arr3) {
    unordered_map<int, int> seen;
    for (int x : arr1) seen[x]++;
    for (int x : arr2) seen[x]++;
    for (int x : arr3) seen[x]++;
    vector<int> out;
    for (int x : arr1) {
        if (seen[x] == 3) out.push_back(x);
    }
    return out;
}
