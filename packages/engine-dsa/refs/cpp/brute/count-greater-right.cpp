vector<int> solve(vector<int>& arr, vector<int>& indices) {
    vector<int> out;
    for (int q : indices) {
        int count = 0;
        for (int j = q + 1; j < (int)arr.size(); j++) if (arr[j] > arr[q]) count++;
        out.push_back(count);
    }
    return out;
}
