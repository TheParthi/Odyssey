vector<bool> solve(vector<vector<int>>& f, vector<vector<int>>& g) {
    int df = -1, dg = -1;
    for (auto& t : f) if (t[0] > 0 && t[1] > df) df = t[1];
    for (auto& t : g) if (t[0] > 0 && t[1] > dg) dg = t[1];
    return {df <= dg, df >= dg, df == dg};
}
