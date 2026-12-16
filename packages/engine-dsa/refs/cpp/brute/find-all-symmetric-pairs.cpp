vector<vector<int>> solve(vector<vector<int>>& pairs) {
    vector<vector<int>> result;
    for (size_t j = 0; j < pairs.size(); j++) {
        for (size_t i = 0; i < j; i++) {
            if (pairs[i][0] == pairs[j][1] && pairs[i][1] == pairs[j][0]) {
                result.push_back(pairs[j]);
                break;
            }
        }
    }
    return result;
}
