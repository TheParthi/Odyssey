int solve(vector<int>& h1, vector<int>& h2) {
    int top = 0, bottom = 0;
    for (size_t i = 0; i < h1.size(); i++) {
        int nt = max(top, bottom + h1[i]);
        int nb = max(bottom, top + h2[i]);
        top = nt;
        bottom = nb;
    }
    return max(top, bottom);
}
