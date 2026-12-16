int solve(vector<vector<int>>& peaks) {
    int count = 0;
    for (size_t i = 0; i < peaks.size(); i++) {
        bool hidden = false;
        for (size_t j = 0; j < peaks.size(); j++)
            if (j != i && abs(peaks[i][0] - peaks[j][0]) <= peaks[j][1] - peaks[i][1]) hidden = true;
        if (!hidden) count++;
    }
    return count;
}
