vector<int> solve(vector<vector<int>>& arrays) {
    vector<int> result;
    for (int x : arrays[0]) {
        bool inAll = true;
        for (size_t r = 1; r < arrays.size() && inAll; r++)
            if (find(arrays[r].begin(), arrays[r].end(), x) == arrays[r].end()) inAll = false;
        if (inAll) result.push_back(x);
    }
    return result;
}
