int solve(int n) {
    unsigned int x = n;
    return (int)(x | (x + 1));
}
