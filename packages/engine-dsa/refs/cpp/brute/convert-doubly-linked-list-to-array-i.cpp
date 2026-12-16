vector<int> solve(vector<int>& values) {
    int n = 0;
    for (int i = 0; i < (int)values.size(); i++) n++;
    vector<int> arr(n);
    int k = 0;
    for (int i = 0; i < (int)values.size(); i++) {
        arr[k] = values[i];
        k++;
    }
    return arr;
}
