vector<int> solve(vector<int>& arr, vector<int>& steps, int startIndex) {
    int n = arr.size();
    int i = startIndex;
    vector<int> out;
    out.push_back(arr[i]);
    for (int jump : steps) {
        i = ((i + jump) % n + n) % n;
        out.push_back(arr[i]);
    }
    return out;
}
