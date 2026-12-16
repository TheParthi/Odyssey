bool solve(vector<vector<int>>& matrix, int target) {
    int i = 0, j = (int)matrix[0].size() - 1;
    while (i < (int)matrix.size() && j >= 0) {
        int value = matrix[i][j];
        if (value == target) return true;
        if (value > target) j--;
        else i++;
    }
    return false;
}
