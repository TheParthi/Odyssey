vector<vector<int>> solve(vector<vector<int>>& threats) {
    vector<vector<int>> list = threats;
    int n = list.size();
    for (int i = 0; i < n; i++) {
        int best = i;
        for (int j = i + 1; j < n; j++) {
            long long sj = 2LL * list[j][1] + list[j][2];
            long long sb = 2LL * list[best][1] + list[best][2];
            if (sj > sb || (sj == sb && list[j][0] < list[best][0])) best = j;
        }
        swap(list[i], list[best]);
    }
    return list;
}
