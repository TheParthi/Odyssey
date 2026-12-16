static vector<vector<int>> spsAdj;
static vector<long long> spsCore;
static unordered_map<long long, int> spsCount;
static int spsTotal;

static void spsWalk(int node, int from) {
    long long key = spsCore[node];
    spsTotal += spsCount[key];
    spsCount[key]++;
    for (int next : spsAdj[node]) if (next != from) spsWalk(next, node);
    spsCount[key]--;
}

int solve(int n, vector<vector<int>>& edges, vector<int>& nums) {
    spsAdj.assign(n, {});
    for (auto& e : edges) { spsAdj[e[0]].push_back(e[1]); spsAdj[e[1]].push_back(e[0]); }
    spsCore.assign(n, 0);
    for (int i = 0; i < n; i++) {
        long long x = nums[i], k = 1;
        for (long long f = 2; f * f <= x; f++) {
            while (x % (f * f) == 0) x /= f * f;
            if (x % f == 0) { x /= f; k *= f; }
        }
        spsCore[i] = k * x;
    }
    spsCount.clear();
    spsTotal = 0;
    spsWalk(0, -1);
    return spsTotal;
}
