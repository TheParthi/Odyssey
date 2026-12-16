static bool fenceInside(const vector<double>& c, const vector<int>& q) {
    return hypot(q[0] - c[0], q[1] - c[1]) <= c[2] + 1e-9;
}

static vector<double> fenceThrough3(const vector<int>& a, const vector<int>& b, const vector<int>& p) {
    double d = 2.0 * (a[0] * (double)(b[1] - p[1]) + b[0] * (double)(p[1] - a[1]) + p[0] * (double)(a[1] - b[1]));
    double sa = (double)a[0] * a[0] + (double)a[1] * a[1];
    double sb = (double)b[0] * b[0] + (double)b[1] * b[1];
    double sp = (double)p[0] * p[0] + (double)p[1] * p[1];
    double ux = (sa * (b[1] - p[1]) + sb * (p[1] - a[1]) + sp * (a[1] - b[1])) / d;
    double uy = (sa * (p[0] - b[0]) + sb * (a[0] - p[0]) + sp * (b[0] - a[0])) / d;
    return {ux, uy, hypot(a[0] - ux, a[1] - uy)};
}

vector<double> solve(vector<vector<int>>& trees) {
    vector<double> c = {(double)trees[0][0], (double)trees[0][1], 0.0};
    for (size_t i = 1; i < trees.size(); i++) {
        if (fenceInside(c, trees[i])) continue;
        c = {(double)trees[i][0], (double)trees[i][1], 0.0};
        for (size_t j = 0; j < i; j++) {
            if (fenceInside(c, trees[j])) continue;
            c = {(trees[i][0] + trees[j][0]) / 2.0, (trees[i][1] + trees[j][1]) / 2.0,
                 hypot(trees[i][0] - trees[j][0], trees[i][1] - trees[j][1]) / 2.0};
            for (size_t k = 0; k < j; k++) if (!fenceInside(c, trees[k])) c = fenceThrough3(trees[i], trees[j], trees[k]);
        }
    }
    return c;
}
