static int longestNBB(vector<vector<int>>& b, int i) {
    int best = 1;
    for (int j = 0; j < (int)b.size(); j++) if (b[j][0] > b[i][0] && b[j][1] > b[i][1]) best = max(best, 1 + longestNBB(b, j));
    return best;
}

int solve(vector<vector<int>>& boxes) {
    int answer = 0;
    for (int i = 0; i < (int)boxes.size(); i++) answer = max(answer, longestNBB(boxes, i));
    return answer;
}
