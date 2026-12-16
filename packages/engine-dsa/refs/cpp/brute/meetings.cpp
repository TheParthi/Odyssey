int solve(vector<int>& start, vector<int>& end) {
    int n = start.size(), best = 0;
    for (int mask = 1; mask < (1 << n); mask++) {
        vector<int> picked;
        for (int i = 0; i < n; i++) if ((mask >> i) & 1) picked.push_back(i);
        stable_sort(picked.begin(), picked.end(), [&](int a, int b) { return start[a] < start[b]; });
        bool ok = true;
        for (int k = 1; k < (int)picked.size() && ok; k++)
            if (start[picked[k]] <= end[picked[k - 1]]) ok = false;
        if (ok) best = max(best, (int)picked.size());
    }
    return best;
}
