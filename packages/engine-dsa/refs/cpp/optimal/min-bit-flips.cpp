int solve(int start, int goal) {
    unsigned int diff = (unsigned int)(start ^ goal);
    int flips = 0;
    while (diff != 0) {
        diff &= diff - 1;
        flips++;
    }
    return flips;
}
