static int bestPHB(vector<int>& runs, int r, int left) {
    if (r == (int)runs.size()) return 0;
    int top = bestPHB(runs, r + 1, left);
    for (int c = 1; c <= runs[r] && c + 1 <= left; c++) top = max(top, c + bestPHB(runs, r + 1, left - c - 1));
    return top;
}

int solve(string road, int budget) {
    vector<int> runs;
    int len = 0;
    for (char ch : road) {
        if (ch == 'x') len++;
        else if (len > 0) { runs.push_back(len); len = 0; }
    }
    if (len > 0) runs.push_back(len);
    return bestPHB(runs, 0, budget);
}
