static bool fenceBruteCovers(const vector<double>& c, const vector<vector<int>>& trees) {
    for (auto& p : trees) {
        if (hypot(p[0] - c[0], p[1] - c[1]) > c[2] + 1e-9) return false;
    }
    return true;
}

vector<double> solve(vector<vector<int>>& trees) {
    int n = trees.size();
    vector<double> best;
    for (int i = 0; i < n; i++) {
        for (int j = i; j < n; j++) {
            vector<int>& a = trees[i];
            vector<int>& b = trees[j];
            vector<double> cand = {(a[0] + b[0]) / 2.0, (a[1] + b[1]) / 2.0,
                                   hypot(a[0] - b[0], a[1] - b[1]) / 2.0};
            if (fenceBruteCovers(cand, trees) && (best.empty() || cand[2] < best[2])) best = cand;
            for (int k = j + 1; k < n; k++) {
                vector<int>& p = trees[k];
                long long d = 2LL * (a[0] * (b[1] - p[1]) + b[0] * (p[1] - a[1]) + p[0] * (a[1] - b[1]));
                if (d == 0) continue;
                long long sa = (long long)a[0] * a[0] + (long long)a[1] * a[1];
                long long sb = (long long)b[0] * b[0] + (long long)b[1] * b[1];
                long long sp = (long long)p[0] * p[0] + (long long)p[1] * p[1];
                double ux = (sa * (b[1] - p[1]) + sb * (p[1] - a[1]) + sp * (a[1] - b[1])) / (double)d;
                double uy = (sa * (p[0] - b[0]) + sb * (a[0] - p[0]) + sp * (b[0] - a[0])) / (double)d;
                vector<double> tri = {ux, uy, hypot(a[0] - ux, a[1] - uy)};
                if (fenceBruteCovers(tri, trees) && (best.empty() || tri[2] < best[2])) best = tri;
            }
        }
    }
    return best;
}
