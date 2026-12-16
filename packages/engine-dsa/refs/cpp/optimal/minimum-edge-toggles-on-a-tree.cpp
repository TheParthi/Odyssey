static vector<vector<pair<int, int>>> metAdj;
static vector<int> metChosen;

static int metOdd(int x, int from, const string& start, const string& target) {
    int need = start[x] == target[x] ? 0 : 1;
    for (auto [y, e] : metAdj[x]) {
        if (y != from) {
            int sub = metOdd(y, x, start, target);
            if (sub == 1) metChosen.push_back(e);
            need ^= sub;
        }
    }
    return need;
}

vector<int> solve(int n, vector<vector<int>>& edges, string& start, string& target) {
    metAdj.assign(n, {});
    metChosen.clear();
    for (int e = 0; e < (int)edges.size(); e++) {
        metAdj[edges[e][0]].push_back({edges[e][1], e});
        metAdj[edges[e][1]].push_back({edges[e][0], e});
    }
    int rest = metOdd(0, -1, start, target);
    if (rest == 1) return {-1};
    sort(metChosen.begin(), metChosen.end());
    return metChosen;
}
