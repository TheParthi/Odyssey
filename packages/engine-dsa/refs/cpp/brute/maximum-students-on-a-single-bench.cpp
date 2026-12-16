int solve(vector<vector<int>>& students) {
    int best = 0;
    for (size_t i = 0; i < students.size(); i++) {
        int bench = students[i][1];
        vector<int> seen;
        for (size_t j = 0; j < students.size(); j++) {
            if (students[j][1] == bench && find(seen.begin(), seen.end(), students[j][0]) == seen.end()) {
                seen.push_back(students[j][0]);
            }
        }
        best = max(best, (int)seen.size());
    }
    return best;
}
