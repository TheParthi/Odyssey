vector<int> solve(vector<int>& arr, vector<int>& steps, int startIndex) {
    int n = arr.size();
    vector<int> out;
    int i = startIndex;
    out.push_back(arr[i]);
    for (int jump : steps) {
        for (int k = 0; k < abs(jump); k++) {
            if (jump > 0) i = i + 1 == n ? 0 : i + 1;
            else i = i == 0 ? n - 1 : i - 1;
        }
        out.push_back(arr[i]);
    }
    return out;
}
