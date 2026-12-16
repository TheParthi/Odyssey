vector<int> solve(int a, int b, vector<vector<int>>& queries) {
    int x = a, y = b;
    while (y != 0) { int r = x % y; x = y; y = r; }
    int g = x;
    vector<int> divs;
    for (long long d = 1; d * d <= g; d++) {
        if (g % d == 0) { divs.push_back((int)d); if (d * d != g) divs.push_back((int)(g / d)); }
    }
    sort(divs.begin(), divs.end());
    vector<int> answers;
    for (auto& qr : queries) {
        int low = qr[0], high = qr[1];
        int lo = 0, hi = (int)divs.size() - 1, pos = -1;
        while (lo <= hi) {
            int mid = (lo + hi) >> 1;
            if (divs[mid] <= high) { pos = mid; lo = mid + 1; } else hi = mid - 1;
        }
        answers.push_back(pos >= 0 && divs[pos] >= low ? divs[pos] : -1);
    }
    return answers;
}
