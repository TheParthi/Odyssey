int solve(vector<int>& boards, int painters, int time) {
    long long cap = *max_element(boards.begin(), boards.end());
    while (true) {
        int used = 1;
        long long load = 0;
        for (int b : boards) {
            if (load + b > cap) {
                used++;
                load = b;
            } else load += b;
        }
        if (used <= painters) return (int)((cap * time) % 10000003);
        cap++;
    }
}
