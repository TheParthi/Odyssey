int solve(vector<vector<int>>& mat) {
    for (int x : mat[0]) {
        bool inAll = true;
        for (size_t r = 1; r < mat.size(); r++) {
            if (find(mat[r].begin(), mat[r].end(), x) == mat[r].end()) {
                inAll = false;
                break;
            }
        }
        if (inAll) {
            return x;
        }
    }
    return -1;
}
