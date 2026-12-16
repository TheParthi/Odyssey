int solve(string road, int budget) {
    vector<int> runs;
    int len = 0, left = budget, fixed = 0;
    for (char ch : road) {
        if (ch == 'x') len++;
        else if (len > 0) { runs.push_back(len); len = 0; }
    }
    if (len > 0) runs.push_back(len);
    sort(runs.rbegin(), runs.rend());
    for (int i = 0; i < (int)runs.size() && left > 1; i++) {
        if (left >= runs[i] + 1) { fixed += runs[i]; left -= runs[i] + 1; }
        else { fixed += left - 1; left = 0; }
    }
    return fixed;
}
