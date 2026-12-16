bool mexSearch(const vector<int>& arr, int left, vector<vector<int>>& ops) {
    int len = arr.size();
    if (left == 1) {
        if (find(arr.begin(), arr.end(), 0) != arr.end()) return false;
        ops.push_back({1, len});
        return true;
    }
    for (int l = 1; l < len; l++) {
        for (int r = l + 1; r <= len; r++) {
            int m = len - (r - l);
            if (m < 2) continue;
            int v = 0;
            while (find(arr.begin() + (l - 1), arr.begin() + r, v) != arr.begin() + r) v++;
            vector<int> next(arr.begin(), arr.begin() + (l - 1));
            next.push_back(v);
            next.insert(next.end(), arr.begin() + r, arr.end());
            ops.push_back({l, r});
            if (mexSearch(next, left - 1, ops)) return true;
            ops.pop_back();
        }
    }
    return false;
}

vector<vector<int>> solve(vector<int>& nums) {
    int depth = 1;
    vector<vector<int>> ops;
    while (!mexSearch(nums, depth, ops)) {
        ops.clear();
        depth++;
    }
    return ops;
}
