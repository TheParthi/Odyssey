vector<int> solve(vector<int>& values) {
    vector<int> arr;
    for (int v : values) arr.push_back(v);
    for (size_t i = 0; i + 1 < arr.size(); i += 2) swap(arr[i], arr[i + 1]);
    return arr;
}
