vector<int> solve(int length, vector<vector<int>>& updates) {
    vector<int> arr(length, 0);
    for (auto& u : updates) for (int i = u[0]; i <= u[1]; i++) arr[i] += u[2];
    return arr;
}
