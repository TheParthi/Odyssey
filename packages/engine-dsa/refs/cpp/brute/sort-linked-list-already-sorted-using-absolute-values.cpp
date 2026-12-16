vector<int> solve(vector<int>& values) {
    vector<int> arr;
    for (int v : values) arr.push_back(v);
    sort(arr.begin(), arr.end());
    vector<int> out(values.size());
    int k = 0;
    for (int i = 0; i < (int)values.size(); i++) {
        out[i] = arr[k];
        k++;
    }
    return out;
}
