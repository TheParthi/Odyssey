int solve(vector<string>& image, int x, int y) {
    int m = image.size(), n = image[0].size();
    auto searchCols = [&](int lo, int hi, bool wantBlack) {
        while (lo < hi) {
            int mid = (lo + hi) / 2;
            bool black = false;
            for (int r = 0; r < m; r++) if (image[r][mid] == '1') { black = true; break; }
            if (black == wantBlack) hi = mid; else lo = mid + 1;
        }
        return lo;
    };
    auto searchRows = [&](int lo, int hi, bool wantBlack) {
        while (lo < hi) {
            int mid = (lo + hi) / 2;
            if ((image[mid].find('1') != string::npos) == wantBlack) hi = mid; else lo = mid + 1;
        }
        return lo;
    };
    int left = searchCols(0, y, true), right = searchCols(y + 1, n, false);
    int top = searchRows(0, x, true), bottom = searchRows(x + 1, m, false);
    return (right - left) * (bottom - top);
}
