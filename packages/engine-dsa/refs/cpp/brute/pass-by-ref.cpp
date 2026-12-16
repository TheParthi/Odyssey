vector<int> solve(vector<int>& arr) {
    vector<int> temp;
    for (int i = (int)arr.size() - 1; i >= 0; i--) temp.push_back(arr[i]);
    for (size_t i = 0; i < arr.size(); i++) arr[i] = temp[i];
    return arr;
}
