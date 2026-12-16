static vector<vector<int>> mssAdj;
static vector<int> mssDown, mssAns, mssGood;

static void mssBelow(int x, int from) {
    mssDown[x] = mssGood[x] == 1 ? 1 : -1;
    for (int y : mssAdj[x]) if (y != from) { mssBelow(y, x); mssDown[x] += max(0, mssDown[y]); }
}

static void mssReroot(int x, int from, int up) {
    mssAns[x] = mssDown[x] + max(0, up);
    for (int y : mssAdj[x]) if (y != from) mssReroot(y, x, mssAns[x] - max(0, mssDown[y]));
}

vector<int> solve(int n, vector<vector<int>>& edges, vector<int>& good) {
    mssAdj.assign(n, {});
    for (auto& e : edges) { mssAdj[e[0]].push_back(e[1]); mssAdj[e[1]].push_back(e[0]); }
    mssGood = good;
    mssDown.assign(n, 0);
    mssAns.assign(n, 0);
    mssBelow(0, -1);
    mssReroot(0, -1, 0);
    return mssAns;
}
