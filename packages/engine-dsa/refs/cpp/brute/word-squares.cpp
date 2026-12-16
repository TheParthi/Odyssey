vector<vector<string>> solve(vector<string>& words) {
    vector<string> sorted(words);
    sort(sorted.begin(), sorted.end());
    int L = sorted[0].size();
    vector<vector<string>> res;
    vector<string> square;
    function<void()> place = [&]() {
        if ((int)square.size() == L) {
            for (int i = 0; i < L; i++)
                for (int j = i + 1; j < L; j++)
                    if (square[i][j] != square[j][i]) return;
            res.push_back(square);
            return;
        }
        for (auto& w : sorted) {
            square.push_back(w);
            place();
            square.pop_back();
        }
    };
    place();
    return res;
}
