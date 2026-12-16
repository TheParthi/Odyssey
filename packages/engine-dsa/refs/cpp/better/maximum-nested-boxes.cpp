static int longestNBM(vector<vector<int>>& b, int i, vector<int>& memo) {
    if (memo[i] != 0) return memo[i];
    int best = 1;
    for (int j = 0; j < (int)b.size(); j++) if (b[j][0] > b[i][0] && b[j][1] > b[i][1]) best = max(best, 1 + longestNBM(b, j, memo));
    return memo[i] = best;
}

int solve(vector<vector<int>>& boxes) {
    vector<int> memo(boxes.size(), 0);
    int answer = 0;
    for (int i = 0; i < (int)boxes.size(); i++) answer = max(answer, longestNBM(boxes, i, memo));
    return answer;
}
