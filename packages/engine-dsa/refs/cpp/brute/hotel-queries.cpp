vector<int> solve(vector<int>& rooms, vector<int>& groups) {
    vector<int> free = rooms, out;
    for (int g : groups) {
        size_t k = 0;
        while (k < free.size() && free[k] < g) k++;
        if (k == free.size()) out.push_back(0);
        else { free[k] -= g; out.push_back(k + 1); }
    }
    return out;
}
