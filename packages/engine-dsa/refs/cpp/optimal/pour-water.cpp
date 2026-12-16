vector<int> solve(vector<int>& heights, int volume, int k) {
    vector<int> h = heights;
    int n = h.size();
    for (int drop = 0; drop < volume; drop++) {
        int spot = k, i = k;
        while (i > 0 && h[i - 1] <= h[i]) {
            if (h[i - 1] < h[i]) spot = i - 1;
            i--;
        }
        if (spot == k) {
            i = k;
            while (i < n - 1 && h[i + 1] <= h[i]) {
                if (h[i + 1] < h[i]) spot = i + 1;
                i++;
            }
        }
        h[spot]++;
    }
    return h;
}
