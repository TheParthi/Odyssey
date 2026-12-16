vector<bool> solve(vector<vector<int>>& f, vector<vector<int>>& g) {
    int top = 0;
    for (auto& t : f) top = max(top, t[1]);
    for (auto& t : g) top = max(top, t[1]);
    vector<long long> cf(top + 1, 0), cg(top + 1, 0);
    for (auto& t : f) cf[t[1]] += t[0];
    for (auto& t : g) cg[t[1]] += t[0];
    int df = top;
    while (cf[df] == 0) df--;
    int dg = top;
    while (cg[dg] == 0) dg--;
    return {df <= dg, df >= dg, df == dg};
}
