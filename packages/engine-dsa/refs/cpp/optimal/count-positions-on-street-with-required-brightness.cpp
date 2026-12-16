int solve(int n, vector<vector<int>>& lights, vector<int>& requirement) {
    vector<int> diff(n + 1, 0);
    for (auto& l : lights) {
        diff[max(0, l[0] - l[1])]++;
        diff[min(n - 1, l[0] + l[1]) + 1]--;
    }
    int bright = 0, count = 0;
    for (int pos = 0; pos < n; pos++) {
        bright += diff[pos];
        if (bright >= requirement[pos]) count++;
    }
    return count;
}
