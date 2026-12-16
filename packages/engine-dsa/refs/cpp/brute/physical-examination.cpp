static int peBest(const vector<int>& h1, const vector<int>& h2, int col, int last) {
    if (col == (int)h1.size()) return 0;
    int result = peBest(h1, h2, col + 1, last);
    if (last != 1) result = max(result, h1[col] + peBest(h1, h2, col + 1, 1));
    if (last != 2) result = max(result, h2[col] + peBest(h1, h2, col + 1, 2));
    return result;
}

int solve(vector<int>& h1, vector<int>& h2) {
    return peBest(h1, h2, 0, 0);
}
