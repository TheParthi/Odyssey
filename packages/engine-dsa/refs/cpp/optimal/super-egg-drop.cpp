int solve(int eggs, int floors) {
    vector<long long> cover(eggs + 1, 0);
    int moves = 0;
    while (cover[eggs] < floors) {
        moves++;
        for (int e = eggs; e >= 1; e--) cover[e] = cover[e] + cover[e - 1] + 1;
    }
    return moves;
}
