vector<vector<int>> solve(vector<vector<int>>& terms1, vector<vector<int>>& terms2) {
    vector<vector<int>> out;
    size_t i = 0, j = 0;
    while (i < terms1.size() && j < terms2.size()) {
        if (terms1[i][1] > terms2[j][1]) out.push_back(terms1[i++]);
        else if (terms1[i][1] < terms2[j][1]) out.push_back(terms2[j++]);
        else {
            int c = terms1[i][0] + terms2[j][0];
            if (c != 0) out.push_back({c, terms1[i][1]});
            i++; j++;
        }
    }
    while (i < terms1.size()) out.push_back(terms1[i++]);
    while (j < terms2.size()) out.push_back(terms2[j++]);
    return out;
}
