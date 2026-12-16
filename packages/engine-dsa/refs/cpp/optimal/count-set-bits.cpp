int solve(int n) {
    unsigned int x = n;
    int count = 0;
    while (x != 0) {
        x &= x - 1;
        count++;
    }
    return count;
}
