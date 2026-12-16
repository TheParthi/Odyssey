vector<int> solve(int length, vector<vector<int>>& updates) {
    vector<int> diff(length + 1, 0);
    for (auto& u : updates) {
        diff[u[0]] += u[2];
        diff[u[1] + 1] -= u[2];
    }
    vector<int> arr(length);
    int running = 0;
    for (int i = 0; i < length; i++) {
        running += diff[i];
        arr[i] = running;
    }
    return arr;
}
