int solve(int n, int presses) {
    int width = min(n, 6);
    set<string> seen;
    for (int pick = 0; pick < 16; pick++) {
        int used = (pick & 1) + ((pick >> 1) & 1) + ((pick >> 2) & 1) + ((pick >> 3) & 1);
        if (used > presses || (presses - used) % 2 == 1) continue;
        string state = "";
        for (int label = 1; label <= width; label++) {
            int flips = (pick & 1)
                + (label % 2 == 0 ? (pick >> 1) & 1 : (pick >> 2) & 1)
                + (label % 3 == 1 ? (pick >> 3) & 1 : 0);
            state += flips % 2 == 0 ? '1' : '0';
        }
        seen.insert(state);
    }
    return (int)seen.size();
}
