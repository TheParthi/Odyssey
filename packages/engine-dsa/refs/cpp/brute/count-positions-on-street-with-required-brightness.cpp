int solve(int n, vector<vector<int>>& lights, vector<int>& requirement) {
    int count = 0;
    for (int pos = 0; pos < n; pos++) {
        int bright = 0;
        for (auto& l : lights) if (l[0] - l[1] <= pos && pos <= l[0] + l[1]) bright++;
        if (bright >= requirement[pos]) count++;
    }
    return count;
}
