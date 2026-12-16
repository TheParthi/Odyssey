int solve(int n, int presses) {
    int width = min(n, 6);
    int masks[4] = {0, 0, 0, 0};
    for (int label = 1; label <= width; label++) {
        int bit = 1 << (label - 1);
        masks[0] |= bit;
        if (label % 2 == 0) masks[1] |= bit;
        if (label % 2 == 1) masks[2] |= bit;
        if (label % 3 == 1) masks[3] |= bit;
    }
    set<int> states = {masks[0]};
    for (int p = 0; p < presses; p++) {
        set<int> next;
        for (int s : states) {
            for (int m : masks) next.insert(s ^ m);
        }
        states = next;
    }
    return (int)states.size();
}
