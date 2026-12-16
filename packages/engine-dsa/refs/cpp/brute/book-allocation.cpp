int solve(vector<int>& pages, int students) {
    if (students > (int)pages.size()) return -1;
    for (int cap = *max_element(pages.begin(), pages.end());; cap++) {
        int count = 1, load = 0;
        for (int p : pages) {
            if (load + p > cap) {
                count++;
                load = p;
            } else load += p;
        }
        if (count <= students) return cap;
    }
}
