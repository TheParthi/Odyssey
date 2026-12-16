int solve(vector<vector<int>>& matrix) {
    vector<int> flat;
    for (auto& row : matrix) for (int x : row) flat.push_back(x);
    int total = 0;
    for (size_t k = 0; k < flat.size(); k++) total += flat[k];
    return total;
}
